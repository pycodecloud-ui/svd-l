import React, { useEffect, useState } from "react";
import { Note } from "@shared/storage";
import { VaultAPI } from "./vaultAPI";
import Editor from "./editor/Editor";
import GraphView from "./graph/GraphView";
import SearchPane from "./search/SearchPane";

declare global {
  interface Window {
    mixnoteAPI: any;
  }
}

const vaultApi = new VaultAPI();

export default function App() {
  const [vaultPath, setVaultPath] = useState<string | null>(null);
  const [notes, setNotes] = useState<Note[]>([]);
  const [active, setActive] = useState<Note | null>(null);
  const [indexUpdatedAt, setIndexUpdatedAt] = useState<number>(0);

  useEffect(() => {
    async function init() {
      const defaultVault = await window.mixnoteAPI.getDefaultVault();
      setVaultPath(defaultVault);
      const list = await vaultApi.list(defaultVault);
      setNotes(list);
      if (list[0]) setActive(list[0]);
      // listen for index updates
      window.mixnoteAPI.onIndexUpdated(async () => {
        const newList = await vaultApi.list(defaultVault);
        setNotes(newList);
        setIndexUpdatedAt(Date.now());
      });
    }
    init();
  }, []);

  async function chooseVault() {
    const p = await window.mixnoteAPI.chooseVault();
    if (!p) return;
    setVaultPath(p);
    const list = await vaultApi.list(p);
    setNotes(list);
    setActive(list[0] || null);
  }

  async function saveNote(updated: Note) {
    if (!vaultPath) return;
    await vaultApi.save(vaultPath, updated);
    const list = await vaultApi.list(vaultPath);
    setNotes(list);
    setActive(list.find(n => n.filepath === updated.filepath) || updated);
  }

  return (
    <div style={{ display: "flex", height: "100vh" }}>
      <div className="sidebar">
        <div className="topbar">
          <button onClick={chooseVault}>Choose Vault</button>
          <span style={{ fontWeight: 600 }}>MixNote</span>
        </div>
        <SearchPane notes={notes} onOpen={(n) => setActive(n)} />
        <h4>Notes</h4>
        <div className="note-list">
          {notes.map(n => (
            <a href="#" key={n.filepath} onClick={() => setActive(n)}>{n.title}</a>
          ))}
        </div>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        <div style={{ flex: 1, display: "flex" }}>
          <div style={{ flex: 1 }}>
            {active ? (
              <Editor note={active} onSave={saveNote} vaultPath={vaultPath!} />
            ) : (
              <div style={{ padding: 20 }}>No active note</div>
            )}
          </div>
          <div style={{ width: 420, borderLeft: "1px solid #eee" }}>
            <GraphView vaultPath={vaultPath} />
          </div>
        </div>
      </div>
    </div>
  );
}