import React, { useMemo, useState } from "react";
import Fuse from "fuse.js";
import { Note } from "@shared/storage";

export default function SearchPane({ notes, onOpen }: { notes: Note[]; onOpen: (n: Note) => void }) {
  const [q, setQ] = useState("");
  const fuse = useMemo(() => new Fuse(notes, { keys: ["title", "content"], threshold: 0.3 }), [notes]);
  const results = q ? fuse.search(q).map(r => r.item) : notes.slice(0, 20);
  return (
    <div style={{ padding: 8 }}>
      <input placeholder="Search notes..." value={q} onChange={(e) => setQ(e.target.value)} style={{ width: "100%", padding: 6 }} />
      <div style={{ marginTop: 8, maxHeight: 220, overflow: "auto" }}>
        {results.map(n => (
          <div key={n.filepath}>
            <a href="#" onClick={() => onOpen(n)}>{n.title}</a>
          </div>
        ))}
      </div>
    </div>
  );
}