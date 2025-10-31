import { app, BrowserWindow, ipcMain, dialog } from "electron";
import path from "path";
import fs from "fs-extra";
import os from "os";
import { startVaultWatcher, stopVaultWatcher, getIndexPath } from "./vault/indexer";

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  if (process.env.NODE_ENV === "development") {
    mainWindow.loadURL("http://localhost:5173");
  } else {
    mainWindow.loadFile(path.join(__dirname, "../renderer/index.html"));
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

app.on("ready", createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (mainWindow === null) createWindow();
});

// IPC: vault chooser & default path
ipcMain.handle("choose-vault", async () => {
  const result = await dialog.showOpenDialog({
    properties: ["openDirectory"]
  });
  if (result.canceled) return null;
  const p = result.filePaths[0];
  await fs.ensureDir(p);
  // start watcher for chosen vault
  startVaultWatcher(p);
  return p;
});

ipcMain.handle("get-default-vault", async () => {
  const defaultPath = path.join(os.homedir(), "MixNoteVault");
  await fs.ensureDir(defaultPath);
  startVaultWatcher(defaultPath);
  return defaultPath;
});

ipcMain.handle("get-index-path", async (_ev) => {
  return getIndexPath();
});

// Graceful shutdown: stop watcher
app.on("before-quit", () => {
  stopVaultWatcher();
});