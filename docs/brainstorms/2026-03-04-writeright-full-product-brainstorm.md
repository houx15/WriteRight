---
date: 2026-03-04
topic: writeright-full-product
---

# WriteRight Full Product Brainstorm

## What We're Building
WriteRight is a macOS writing app for solo content writers who heavily use AI chats but do not deeply understand AI tooling.  
The product replaces copy-paste loops across chat windows and documents with one integrated writing environment where AI operates in project context.

Core user feeling target:
- "I am writing with AI in one place."
- "AI understands my project and style."
- "AI changes are safe and under my control."

## Primary User
- Solo content writer (not team-first)
- AI-heavy behavior today (chat + copy/paste + manual edits)
- Low AI literacy (needs simple, guided UX)

## Core Product Outcome (v1)
Unified writing surface where:
1. AI has persistent project context
2. AI edits are reviewed safely paragraph-by-paragraph
3. Style guidance is applied by default
4. Workflow friction from multi-tool copy/paste is reduced

## Product Decisions (Locked)

### Interaction Model
- AI is explicit-invocation only in v1 (no proactive interruptions)
- Mandatory accept/reject review for all AI edits before document mutation

### Information Architecture
- Left panel (foldable): project/worktree, create project, settings
- Center (primary): WYSIWYG editor with hideable formatting toolbar
- Right panel (foldable): agent bar with default roles (`writer`, `reviewer`, `grammar checker`) and extensible roles

### Content Model
- Canonical user content remains in local project files
- WYSIWYG default with optional markdown view toggle
- No dedicated export feature in v1 (content remains locally accessible)

### Style Rules
- Style guide format: free-text
- Style guide should be naturally readable/editable by user

### Agent Context and Memory
- Each role has separate context
- Default context: current file + style guide + role memory
- Agent may request reading other files when needed
- Cross-file access policy: ask permission each time, with optional "Always allow"
- Memory behavior: automatic always-on learning
- Memory transparency: user can read learned memory (Claude-like trust model)
- Memory management lives in Settings

### Model and Provider Setup
- User configures provider/model/API key in Settings
- Model can be assigned per role (same or different)
- Provider scope target:
  - OpenAI
  - Anthropic
  - Gemini
  - OpenAI-compatible endpoints
  - Anthropic-compatible endpoints
- API keys stored encrypted locally
- Include "Test connection" in Settings

### Project and Storage
- Onboarding path: create new project in app (v1 default)
- Storage split:
  - Content files in normal local folders
  - Memory/settings in app-internal storage

### Versioning
- Auto snapshots + manual save points in v1

### Platform and Connectivity
- Platform: macOS only (v1)
- App works offline for writing/editing
- AI capabilities available only when online

### Commercial Scope
- Open source for now
- No pricing gate decision in v1

### Workflow Automation
- No multi-agent workflows/orchestration in v1

## Success Metric (Primary)
- `% of AI edit suggestions accepted by users`

Why this metric:
- Directly measures whether AI output quality is trusted and useful in real writing flow.
- Closely maps to "writing with AI" value without requiring complex business instrumentation first.

## Open Questions
- Memory inspection UX details: exact shape of the "read what AI learned" screen in Settings.
- Permissions UX details: granularity of "Always allow" (per-agent per-project is recommended default).
- Local encryption implementation specifics for API key storage on macOS.

## Next Steps
1. Review and refine this brainstorm as product source-of-truth.
2. Move to planning with scoped v1 milestones only after confirmation.
