---
title: feat: Initialize WriteRight Editor Core
type: feat
status: completed
date: 2026-03-04
brainstorm: docs/brainstorms/2026-03-04-writeright-initialization-brainstorm.md
---

# WriteRight Editor Core Initialization Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a runnable, testable initialization slice of WriteRight that proves project-based markdown editing with style-bound AI paragraph diff accept/reject.

**Architecture:** Use a dependency-light JavaScript codebase with pure core domain modules and a thin browser UI shell that maps directly to future Tauri embedding. Keep project content as markdown files plus `.writeright/style.json`. Implement paragraph-level review as first-class behavior and keep AI calls stubbed for now.

**Tech Stack:** Node.js 20, native ESM, built-in `node:test`, static HTML/CSS/JS UI shell.

---

## Research Summary

- Repo patterns: no prior app code exists; initialization can define first conventions.
- Learnings docs: none found in `docs/solutions/`.
- SpecFlow analysis applied to scope:
  - Happy path covered: open file, edit, style-aware rewrite, paragraph accept/reject.
  - Edge cases to include now: missing style config fallback, empty selection behavior, inserted/deleted paragraphs in review.
  - Deferred intentionally: true model integration, git-backed history UI, multi-role orchestration.

## Task Checklist

- [x] Task 1: Scaffold project runtime and sample workspace data
- [x] Task 2: Implement core modules with test-first coverage
- [x] Task 3: Build editor shell UI (file tree, editor, AI panel, review panel)
- [x] Task 4: Add docs, run build/test verification, and mark plan complete

### Task 1: Scaffold Project Runtime and Sample Workspace Data

**Files:**
- Create: `package.json`
- Create: `scripts/build.mjs`
- Create: `scripts/dev.mjs`
- Create: `src/index.html`
- Create: `src/styles.css`
- Create: `src/main.js`
- Create: `sample-project/chapter-01.md`
- Create: `sample-project/chapter-02.md`
- Create: `sample-project/.writeright/style.json`

**Step 1: Write the failing smoke test for project bootstrap**

Create `tests/bootstrap.test.js` asserting `package.json` scripts and required sample files exist.

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/bootstrap.test.js`
Expected: FAIL because runtime files do not exist yet.

**Step 3: Write minimal runtime scaffold**

Add `package.json` scripts (`dev`, `build`, `test`) and basic HTML/CSS/JS shell and sample project files.

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/bootstrap.test.js`
Expected: PASS.

### Task 2: Implement Core Modules with Test-First Coverage

**Files:**
- Create: `src/core/style-rules.js`
- Create: `src/core/paragraph-review.js`
- Create: `src/core/project-store.js`
- Create: `src/core/ai-context.js`
- Test: `tests/style-rules.test.js`
- Test: `tests/paragraph-review.test.js`
- Test: `tests/project-store.test.js`
- Test: `tests/ai-context.test.js`

**Step 1: Write failing tests for style rules and paragraph review behaviors**

Cover required behavior:
- style config defaults when missing
- validation for required style fields
- paragraph-level diff states: unchanged/modified/inserted/deleted
- accept/reject materialization.

**Step 2: Run tests to verify RED state**

Run: `npm test -- tests/style-rules.test.js tests/paragraph-review.test.js`
Expected: FAIL with missing module errors.

**Step 3: Implement minimal core logic**

Implement pure functions only, no framework dependencies.

**Step 4: Run tests to verify GREEN state**

Run: `npm test -- tests/style-rules.test.js tests/paragraph-review.test.js`
Expected: PASS.

**Step 5: Add project-store and ai-context tests first, then implement**

Run red-green cycle for file loading/writing and prompt context assembly.

### Task 3: Build Editor Shell UI (File Tree, Editor, AI Panel, Review Panel)

**Files:**
- Modify: `src/index.html`
- Modify: `src/styles.css`
- Modify: `src/main.js`

**Step 1: Write failing UI integration test**

Create `tests/ui-state.test.js` for the state reducer functions used by UI: file switch, text update, rewrite request with no selection, apply paragraph decision.

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/ui-state.test.js`
Expected: FAIL with missing exported functions.

**Step 3: Implement UI state + rendering**

Implement:
- left file tree from sample project
- center editor
- right AI panel with style summary
- review panel with per-change accept/reject buttons.

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/ui-state.test.js`
Expected: PASS.

### Task 4: Add Docs, Run Build/Test Verification, and Mark Plan Complete

**Files:**
- Create: `README.md`
- Modify: `docs/plans/2026-03-04-feat-initialize-writeright-editor-core-plan.md`

**Step 1: Document how to run and what is implemented**

Include architecture boundaries and deferred items.

**Step 2: Run full verification**

Run:
- `npm run build`
- `npm test`

Expected:
- build exits 0 and writes static output to `dist/`
- tests all pass.

**Step 3: Update plan checkboxes and status**

Change all checklist items to `[x]` and set frontmatter `status: completed`.
