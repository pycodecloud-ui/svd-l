import chokidar from "chokidar";
import path from "path";
import fs from "fs-extra";
import matter from "gray-matter";
import { parseWikilinks } from "../renderer/src/utils/linkUtils";
import { EventEmitter } from "events";
import os from "os";

type Index = {
  notes: {
    [filepath: string]: {
      id: string;
      title: string;
      tags?: string[];
      links: string[]; // wikilinks found in file
      updated_at: string;
    };
  };
  backlinks: {
    [target: string]: string[]; // target -> array of source filepaths
  };
};

const emitter = new EventEmitter();
let watcher: chokidar.FSWatcher | null = null;
let currentVault: string | null = null;
const INDEX_DIR = path.join(os.homedir(), ".mixnote");
const INDEX_FILE = path.join(INDEX_DIR, "index.json");

export function getIndexPath() {
  return INDEX_FILE;
}

async function readAllNotes(vaultDir: string) {
  const files = await fs.readdir(vaultDir);
  const mdFiles = files.filter(f => f.endsWith(".md"));
  const result: { filepath: string; content: string; parsed: any }[] = [];
  for (const f of mdFiles) {
    const fp = path.join(vaultDir, f);
    try {
      const raw = await fs.readFile(fp, "utf8");
      const parsed = matter(raw);
      result.push({ filepath: fp, content: parsed.content, parsed });
    } catch (e) {
      // ignore unreadable files
    }
  }
  return result;
}

function buildIndexFromNotes(notes: { filepath: string; content: string; parsed: any }[]) : Index {
  const idx: Index = { notes: {}, backlinks: {} };
  for (const n of notes) {
    const title = (n.parsed.data && n.parsed.data.title) || path.basename(n.filepath, ".md");
    const id = (n.parsed.data && n.parsed.data.id) || path.basename(n.filepath);
    const links = parseWikilinks(n.content);
    idx.notes[n.filepath] = {
      id,
      title,
      tags: (n.parsed.data && n.parsed.data.tags) || [],
      links,
      updated_at: new Date().toISOString()
    };
  }
  // backlinks
  for (const [fp, meta] of Object.entries(idx.notes)) {
    for (const link of meta.links) {
      // store backlink mapping by title/key
      if (!idx.backlinks[link]) idx.backlinks[link] = [];
      idx.backlinks[link].push(fp);
    }
  }
  return idx;
}

async function persistIndex(idx: Index) {
  await fs.ensureDir(INDEX_DIR);
  await fs.writeFile(INDEX_FILE, JSON.stringify(idx, null, 2), "utf8");
  emitter.emit("updated", idx);
}

export async function buildAndPersistIndex(vaultDir: string) {
  const notes = await readAllNotes(vaultDir);
  const idx = buildIndexFromNotes(notes);
  await persistIndex(idx);
  return idx;
}

export function onIndexUpdated(cb: (idx: Index) => void) {
  emitter.on("updated", cb);
}

export function startVaultWatcher(vaultDir: string) {
  if (watcher) {
    watcher.close();
    watcher = null;
  }
  currentVault = vaultDir;
  // initial build
  buildAndPersistIndex(vaultDir).catch(console.error);
  watcher = chokidar.watch(vaultDir, { ignoreInitial: true, depth: 2 });
  watcher.on("add", async () => {
    await buildAndPersistIndex(vaultDir);
  });
  watcher.on("change", async () => {
    await buildAndPersistIndex(vaultDir);
  });
  watcher.on("unlink", async () => {
    await buildAndPersistIndex(vaultDir);
  });
}

export function stopVaultWatcher() {
  if (watcher) {
    watcher.close();
    watcher = null;
  }
}