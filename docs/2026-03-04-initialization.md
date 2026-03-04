# WriteRight: Project-Level AI Operations for Writers

## One-Line Definition

Bring the full paradigm of agentic engineering to the writing domain — project-level AI operations for people who write deeply with AI.

---

## Core Insight

### The Asymmetry Between Coding and Writing

Vibe coding has come a long way. Developers have IDEs, CLI, Git, MCP, AGENTS.md — their entire workflow is wired together by agentic engineering. AI doesn't write code in a vacuum; it understands the full codebase before it touches anything.

Writers have none of this. They copy-paste between different AI chat windows. Every new conversation, the AI meets their project for the first time. The hidden cost of context management is borne by everyone, solved by no one.

This problem is getting worse, not better. The more powerful AI becomes, the more people rely on it for writing, and the more painful context fragmentation gets.

### The Structural Impossibility of Chat Windows

This isn't about "slightly better UX." Chat windows are structurally incapable of certain things:

- AI cannot see an entire writing project's files and understand the relationships between them
- AI cannot edit directly in the manuscript with per-paragraph accept/reject
- Multiple agents cannot work simultaneously within the same project
- Project-level style constraints cannot be automatically applied to every AI output

These four impossibilities justify the existence of a new product. Claude Code succeeded in the coding domain precisely because it delivered capabilities that were structurally impossible in a chat window — project-level permissions and operations. The writing domain needs the same breakthrough.

---

## Product Design

### Target User

People who already use AI deeply and daily for writing. Their pain is not "I can't write" — it's "my AI collaboration workflow is broken." They copy-paste between tools, re-explain context every session, and cannot accumulate project knowledge over time.

We do not target traditional writers. We do not try to convert people who are fine with Word.

### Core Experience

**Project = Folder.** A book, a content series, a long-form essay — each is a folder. Inside: plain markdown files plus a config directory for style guides, agent configs, and project memory. User content is always standard markdown, openable by any other tool.

**Writing = Editing.** The center is a WYSIWYG markdown editor. Users see formatted text while writing; files are saved as .md. This is not a code editor with a skin change — it's a native writing interface designed for prose.

**AI = Project Member.** The right panel hosts AI. AI sees the entire project, understands the style guide, and works within the full context. Users can discuss before drafting, select text to request changes, and review modifications as diffs — accepting or rejecting per paragraph.

**Style File = Rules.** A config file in the project root (analogous to AGENTS.md) defines style rules, terminology, target audience, and writing constraints. All AI operations are automatically bound by these rules. Users never need to repeat their preferences.

### Multi-Role Agents

AI can take different roles — idea generator, writer, formatter, style QA, reviewer.

Role separation delivers value at three levels:

1. **User perception.** Names and role definitions shape expectations. Even if the underlying model is the same, users interact differently with a "reviewer" than with a "writer."
2. **Context isolation.** Different roles hold different context compositions. The reviewer doesn't need the writer's chain of thought. Style QA always holds the style guide as its core context.
3. **Configurable automation.** Users can participate deeply in every step, or let multiple agents collaborate to produce a finished draft.

Whether multi-role is truly needed — and whether different agents will develop distinct skills and memory over time — let data tell. The product provides the capability without forcing its use.

### Project Memory

After each task, an experience summary can be run to update project memory. Memory is visible and editable by the user — never a black box.

Early versions should not attempt complex "persistent learning." Instead, focus on project-level context — style files, terminology, existing content. This static context alone is already ten times better than any existing tool. Memory is a progressive enhancement on top of this foundation.

### Version Control

Git under the hood. The UI wraps it as "version history" and "revert to a previous version." Users don't need to understand Git concepts. "I want to try two directions for this article" is a branch. "This edit was bad" is a revert.

### MCP Openness

The product exposes an MCP server so external AI tools can operate on writing projects through the standard protocol. The product's own agents can also call external capabilities via MCP client — translation, fact-checking, search, publishing.

---

## Competitive Landscape

### The Gap in Existing Products

| Product | Project Concept | AI | Writing-Focused | Project-Level AI Context |
|---------|----------------|-----|-----------------|-------------------------|
| Ulysses / Scrivener | ✓ | ✗ | ✓ | ✗ |
| ChatGPT / Claude | ✗ | ✓ | ✗ | ✗ |
| Notion | ✓ | Weak | ✗ | ✗ |
| Obsidian | ✓ | Plugins | ✗ | ✗ |
| Cursor / Windsurf | ✓ | ✓ | ✗ | ✓ (code-oriented) |
| WenShape | ✓ | ✓ | ✓ (novels only) | Partial |
| Mooncyan | ✓ | ✓ | ✗ | ✓ (knowledge mgmt) |

The intersection of "project-level AI context + writing-focused" is empty.

### Key References

- **WenShape** validates that multi-role agents (writer + archivist), diff editing, and project context management work in writing scenarios. But it only does novels — extremely vertical.
- **Mooncyan** validates that "structured context + AI collaboration" is a model users will pay for. But it leans toward knowledge management, not writing.
- **Cursor** is the most important interaction design reference — how to command agents while editing content, how to present changes for accept/reject, how to manage context. The core interaction problems are nearly identical to the writing scenario. They need translation, not reinvention.
- **Ulysses** proves that writers are willing to pay for and migrate to a dedicated writing tool, even when free alternatives are everywhere.

---

## Key Design Principles

### Focus Only on Writing

No project management. No knowledge base. No note-taking system. Obsidian and Notion are notorious for complexity; writing tools that also do project management are destined for the same fate. This product does one thing: help users write well with AI.

### Cognitive Load Is the Ceiling

The ceiling for tools is not features — it's cognitive load. For every feature, ask: is this needed on day one, should it be hidden in advanced settings, or should it never be exposed at all?

### Structural Differences Between Writing and Coding

Do not directly copy IDE interactions. Coding operates at the line level; writing operates at the paragraph and section level. Code output is the code itself; writing output requires formatting and layout. Code context is function calls and type systems; writing context is narrative threads, argument structure, and consistency. These differences mean that selection granularity, diff presentation, and navigation must all be redesigned for writing.

### Content Always Belongs to the User

All content is stored as standard markdown files. No lock-in, no proprietary formats. Users can open their files with any other tool at any time.

---

## Positioning and Expectations

This is a small product. An open-source project, or a tool deeply loved by a small group of people.

No moat, no platform effects. Ready to become ashes the day Obsidian or Notion evolves into something similar — though that day may never come.

The reason it exists is simple: the person building it needs it.

---

## MVP Scope

The first usable version needs only:

1. A WYSIWYG markdown editor that can open a folder as a project, with a file tree on the left
2. An AI panel on the right that can converse, see the current file, and read the project style file
3. Text selection for AI modification, with changes shown as diffs that users can accept/reject
4. A project config file where users define style rules

Nothing else. Multi-role agents, memory systems, version control, MCP, embedding visualization — all deferred until real usage reveals what's actually missing.

---

## Unvalidated Assumptions

The following hypotheses need validation through actual use:

1. Do writers truly need project-level context, or is single-file AI assistance sufficient?
2. Is multi-role agent design a real need or over-engineering?
3. Will users migrate to a new writing environment, even if content is standard markdown?
4. Is "general-purpose writing" a viable category, or must it be verticalized like WenShape?

These questions cannot be answered through discussion. Only building will tell.
