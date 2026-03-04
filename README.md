# WriteRight

WriteRight is an editor foundation for non-technical writers who collaborate deeply with AI across an entire writing project.

This initialization slice implements:

- Project-oriented file model (markdown files + `.writeright/style.json`)
- Three-pane editor shell:
  - left: file tree
  - center: markdown editing surface
  - right: style-bound AI collaboration panel
- Paragraph-level diff review with per-change accept/reject
- Test-covered core modules for style rules, project I/O, AI context assembly, and review state transitions

## Run Locally

Requirements:

- Node.js 20+

Commands:

```bash
npm run dev
npm run build
npm test
```

Dev server defaults to `http://localhost:4173`.

## Architecture

Core domain modules:

- `src/core/style-rules.js` - style rule normalization and validation
- `src/core/project-store.js` - project file discovery and read/write APIs
- `src/core/ai-context.js` - AI prompt context assembly from project + style + selection
- `src/core/paragraph-review.js` - paragraph diff + accept/reject materialization
- `src/ui/editor-state.js` - pure state transitions for the editor workflow

UI shell:

- `src/index.html`
- `src/styles.css`
- `src/main.js`

## Current Scope vs Deferred Scope

Implemented now:

- Single-agent rewrite workflow with deterministic local rewrite simulation
- Paragraph review and application flow
- Sample project bootstrap and style file

Deferred intentionally:

- Real model/provider integration
- Multi-role agent orchestration
- Full WYSIWYG markdown engine
- Git-backed history UX
- MCP server/client integration
