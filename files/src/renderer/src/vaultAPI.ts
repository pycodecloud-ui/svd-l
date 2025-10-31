import { listNotes, readNote, writeNote, Note } from "@shared/storage";

export class VaultAPI {
  async list(vaultDir: string): Promise<Note[]> {
    return await listNotes(vaultDir);
  }
  async read(filepath: string): Promise<Note> {
    return await readNote(filepath);
  }
  async save(vaultDir: string, n: Partial<Note> & { title: string; filepath?: string }): Promise<string> {
    return await writeNote(vaultDir, n as any);
  }
}