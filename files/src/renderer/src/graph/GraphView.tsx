import React, { useEffect, useRef } from "react";
import cytoscape from "cytoscape";
import fs from "fs";
import path from "path";

type Props = {
  vaultPath: string | null;
};

export default function GraphView({ vaultPath }: Props) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const cyRef = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    if (!cyRef.current) {
      cyRef.current = cytoscape({
        container: containerRef.current,
        elements: [],
        style: [
          { selector: "node", style: { "background-color": "#1976d2", label: "data(label)", color: "#fff", "text-valign":"center", "text-halign":"center" } },
          { selector: "edge", style: { width: 2, "line-color": "#999", "target-arrow-color": "#999", "target-arrow-shape": "triangle" } }
        ],
        layout: { name: "cose" }
      });
    }
  }, []);

  useEffect(() => {
    async function loadIndex() {
      if (!vaultPath) return;
      // index is persisted in user's homedir .mixnote/index.json
      const idxPath = await (window as any).mixnoteAPI.getIndexPath();
      try {
        const raw = fs.readFileSync(idxPath, "utf8");
        const idx = JSON.parse(raw);
        const nodes = Object.values(idx.notes).map((n: any) => ({ data: { id: n.id, label: n.title } }));
        const edges: any[] = [];
        for (const [target, sources] of Object.entries(idx.backlinks)) {
          for (const s of sources as string[]) {
            const srcMeta = idx.notes[s];
            if (!srcMeta) continue;
            edges.push({ data: { id: `${srcMeta.id}->${target}`, source: srcMeta.id, target } });
          }
        }
        const cy = cyRef.current;
        cy.elements().remove();
        cy.add([...nodes, ...edges]);
        cy.layout({ name: "cose" }).run();
      } catch (e) {
        // ignore missing index
      }
    }
    loadIndex();
  }, [vaultPath]);

  return <div ref={containerRef} style={{ width: "100%", height: "100%" }} />;
}