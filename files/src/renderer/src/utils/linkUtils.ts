export function parseWikilinks(md: string): string[] {
  const matches = md.match(/\[\[([^\]]+)\]\]/g);
  if (!matches) return [];
  return Array.from(new Set(matches.map(m => m.replace(/^\[\[|\]\]$/g, "").trim())));
}