import fs from "fs-extra";
import path from "path";
import matter from "gray-matter";
import { v4 as uuidv4 } from "uuid";

export type Note = {
  id: string;
  title: string;
  filepath: string;
  content: string;
  frontmatter?: any;
};

export async function ensureVault(dir: string) {
  await fs.ensureDir(dir);
  return dir;
}

export async function listNotes(vaultDir: string): Promise<Note[]> {
  const files = await fs.readdir(vaultDir);
  const notes: Note[] = [];
  for (const f of files) {
    if (!f.endsWith(".md")) continue;
    const filepath = path.join(vaultDir, f);
    const raw = await fs.readFile(filepath, "utf8");
    const parsed = matter(raw);
    const title =
      parsed.data && parsed.data.title ? parsed.data.title : path.basename(f, ".md");
    const id = parsed.data && parsed.data.id ? parsed.data.id : uuidv4();
    notes.push({
      id,
      title,
      filepath,
      content: parsed.content,
      frontmatter: parsed.data
    });
  }
  return notes;
}

export async function readNote(filepath: string): Promise<Note> {
  const raw = await fs.readFile(filepath, "utf8");
  const parsed = matter(raw);
  const title =
    parsed.data && parsed.data.title ? parsed.data.title : path.basename(filepath, ".md");
  const id = parsed.data && parsed.data.id ? parsed.data.id : uuidv4();
  return {
    id,
    title,
    filepath,
    content: parsed.content,
    frontmatter: parsed.data
  };
}

export async function writeNote(vaultDir: string, note: Partial<Note>) {
  if (!note.title) throw new Error("note.title required");
  const filename = `${note.title.replace(/[\\/:"*?<>|]+/g, "_")}.md`;
  const filepath = path.join(vaultDir, filename);
  const fm = Object.assign({}, note.frontmatter || {}, { id: note.id || uuidv4(), title: note.title });
  const body = matter.stringify(note.content || "", fm);
  await fs.writeFile(filepath, body, "utf8");
  return filepath;
}