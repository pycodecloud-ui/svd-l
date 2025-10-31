import { contextBridge, ipcRenderer } from "electron";

contextBridge.exposeInMainWorld("mixnoteAPI", {
  chooseVault: () => ipcRenderer.invoke("choose-vault"),
  getDefaultVault: () => ipcRenderer.invoke("get-default-vault"),
  getIndexPath: () => ipcRenderer.invoke("get-index-path"),
  // Generic IPC for index changes events
  onIndexUpdated: (cb: (index: any) => void) => {
    ipcRenderer.on("index-updated", (_e, data) => cb(data));
  },
  // RPC-like invoke for other actions can be added here
});