import React, { useEffect, useRef, useState } from "react";
import * as monaco from "monaco-editor";
import { Note } from "@shared/storage";
import { parseWikilinks } from "../utils/linkUtils";
import { encryptTextIfNeeded, decryptTextIfNeeded } from "../e2ee/e2ee";

type Props = {
  note: Note;
  vaultPath: string;
  onSave: (note: Note) => Promise<void>;
};

export default function Editor({ note, onSave, vaultPath }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);
  const [content, setContent] = useState(note.content);

  useEffect(() => {
    setContent(note.content);
    // initialize editor
    if (!containerRef.current) return;
    if (!editorRef.current) {
      editorRef.current = monaco.editor.create(containerRef.current, {
        value: note.content,
        language: "markdown",
        automaticLayout: true,
        minimap: { enabled: false }
      });
      editorRef.current.onDidChangeModelContent(() => {
        const v = editorRef.current!.getValue();
        setContent(v);
      });
    } else {
      editorRef.current.setValue(note.content);
    }
    return () => {
      // keep editor alive for app lifecycle; cleanup on unmount if needed
    };
  }, [note.filepath]);

  useEffect(() => {
    // Simple wikilink autocomplete provider
    const provider = monaco.languages.registerCompletionItemProvider("markdown", {
      triggerCharacters: ["["],
      provideCompletionItems: (model, position) => {
        const textUntil = model.getValueInRange({ startLineNumber: 1, startColumn: 1, endLineNumber: position.lineNumber, endColumn: position.column });
        if (!textUntil.endsWith("[[")) return { suggestions: [] };
        // retrieve titles from index file on disk (fast method: fetch via window.mixnoteAPI.getIndexPath)
        // For simplicity, return empty list here; a complete implementation queries the index
        return { suggestions: [] };
      }
    });
    return () => provider.dispose();
  }, []);

  function addBlockIdsIfMissing(md: string) {
    return md
      .split("\n\n")
      .map(block => {
        if (/\^([a-z0-9]{6,})$/.test(block.trim())) return block;
        const id = Math.random().toString(36).slice(2, 10);
        return `${block}\n^${id}`;
      })
      .join("\n\n");
  }

  async function handleSave() {
    const contentWithIds = addBlockIdsIfMissing(content);
    const updated: Note = {
      ...note,
      content: contentWithIds
    };
    // E2EE: encrypt if vault is locked; encryptTextIfNeeded will noop if not configured
    const toSave = await encryptTextIfNeeded(vaultPath, contentWithIds);
    updated.content = toSave;
    await onSave(updated);
  }

  const wikilinks = parseWikilinks(content);

  return (
    <div style={{ height: "100%", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: 8, borderBottom: "1px solid #eee" }}>
        <button onClick={handleSave}>Save</button>
        <span style={{ marginLeft: 12 }}>{note.title}</span>
      </div>
      <div style={{ display: "flex", flex: 1 }}>
        <div ref={containerRef} style={{ width: "70%", height: "100%" }} />
        <div style={{ width: "30%", padding: 12, borderLeft: "1px solid #f3f3f3", overflow: "auto" }}>
          <h4>Wikilinks</h4>
          <ul>
            {wikilinks.map((w, i) => <li key={i}>{w}</li>)}
          </ul>
        </div>
      </div>
    </div>
  );
}