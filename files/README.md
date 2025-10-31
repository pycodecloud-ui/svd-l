```markdown
# MixNote — Full Mix of Joplin + Logseq + Foam (Electron + React + TypeScript)

This repository is a working, local-first Obsidian-like note editor starter:
- Editor: Monaco-based Markdown editor with wikilink autocomplete
- Storage: Plain Markdown files in a vault with YAML frontmatter
- Block-level IDs and basic block addressing
- Backlink indexer (persistent on-disk index `.mixnote/index.json`) with file watcher
- Graph view using Cytoscape showing notes and links
- Git sync helper CLI (tools/git-sync.js)
- MVP E2EE: passphrase-based vault encryption (per-file AES-GCM using libsodium-wrappers)
- Dev tooling: Vite-powered renderer, Electron main/preload

Getting started (dev)
1. Clone the repo
2. Install dependencies:
   npm install
3. Start dev (renderer + electron):
   npm run start

Build (production)
- npm run build
- Packaging configured as placeholders; adapt electron-builder or other packager as desired.

Vaults & Encryption
- By default the app uses `~/MixNoteVault`. You can choose another vault from the UI.
- To enable E2EE for a vault: use the "Lock/Encrypt Vault" UI (implemented in E2EE module). The passphrase derives a symmetric key and encrypts files in-place (MVP: be careful — backup your vault before enabling E2EE).
- Encrypted files are stored as `.enc` files; the index stores metadata for quick unlock.

Important notes (MVP)
- This is an early full-featured scaffold. Features like conflict-resolution UI, plugin API, mobile clients, marketplace, and advanced E2EE key recovery are future work.
- Backup your data before enabling encryption or running sync scripts.
- For production packaging and code signing adjust electron-builder config and update app IDs.

Next steps I will do (automated in follow-ups)
- Add robust conflict-resolution UI and three-way merge logic for sync.
- Add plugin loading sandbox and theme engine.
- Expand tests and CI for packaging and cross-platform build.

License: MIT
```