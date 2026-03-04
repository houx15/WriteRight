# WriteRight

WriteRight is a macOS-first Tauri writing editor for non-technical, AI-heavy writers.

It keeps writing, AI drafting, review diffs, role memory, and project files in one place.

## v1 Scope

- Tauri v2 desktop shell + vanilla JS frontend
- WYSIWYG default editor with markdown view toggle
- Foldable left/center/right layout
- Theme and typography controls (light/dark/custom background, font size/line height/paragraph spacing)
- Role-oriented settings (`writer`, `reviewer`, `grammar`) with provider/model mapping
- Secure API key storage through desktop keychain (Tauri runtime)
- Mandatory paragraph-level accept/reject before AI edits are applied
- Local project file worktree APIs
- Cross-file read permission gating with optional always-allow
- Role-scoped memory logging
- Snapshot save/restore (auto + manual)
- Offline AI gating + `% accepted` suggestion metric

## Requirements

- Node.js 20+
- Rust toolchain (`cargo`) for Tauri desktop build/test

## Commands

```bash
npm install
npm test
npm run build
npm run dev
npm run tauri:dev
npm run tauri:build
```

## Current Verification Status (2026-03-04)

- `npm test`: pass
- `npm run build`: pass
- `source ~/.zshrc && cd src-tauri && cargo test`: pass
- `source ~/.zshrc && npm run tauri:build`: pass

## Project Structure

- `src/` frontend app, state, and core logic
- `src/bridge/` frontend-to-Tauri command bridges
- `src-tauri/` Rust commands and persistence modules
- `tests/` Node test suite
- `docs/plans/` implementation plans
- `docs/brainstorms/` discovery and product decisions
