---
title: feat: Build Tauri-First WriteRight v1
type: feat
status: completed
date: 2026-03-04
source_brainstorm: docs/brainstorms/2026-03-04-writeright-full-product-brainstorm.md
---

# Tauri-First WriteRight v1 Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Deliver a macOS Tauri desktop app where solo writers can write in one place, invoke role-based AI explicitly, review paragraph diffs safely, and keep project content in local files.

**Architecture:** Use Tauri v2 as the desktop shell, keep the JS editor core for interaction speed, and move desktop/system responsibilities to Rust commands exposed via `invoke`. Persist content in local project folders, and persist memory/settings/snapshots in app-internal storage. Enforce explicit AI invocation, mandatory accept/reject before mutation, and strict backend safety boundaries around AI-triggered operations.

**Tech Stack:** Tauri v2 (Rust), vanilla JS frontend, Node `node:test`, Rust unit tests, macOS keychain via `keyring` crate, app data storage via `rusqlite` + JSON.

---

## Scope Locks (From Brainstorm)

- macOS only
- Tauri v2 only (desktop architecture baseline)
- WYSIWYG default + markdown toggle
- Left/center/right foldable layout
- Visual style follows Apple Human Interface Guidelines for macOS desktop interactions
- Theme controls in Settings: light, dark, and custom background color modes
- Typography and spacing quality bar benchmarked against `vmark.app` patterns (readability-first, generous spacing, refined font controls)
- Explicit AI invocation only (no proactive agent)
- Mandatory paragraph-level review for all AI edits
- Free-text style guide
- Role-based agents with separate contexts
- Per-request cross-file access prompt with optional "Always allow"
- Automatic memory learning, readable in Settings
- Provider settings (OpenAI/Anthropic/Gemini + compatible APIs), model per role
- API keys encrypted locally + test connection
- Content files local; memory/settings app-internal
- Auto snapshots + manual save points
- Offline writing works; AI actions online-only
- AI command operations constrained by backend allowlist + project-root sandbox
- Primary metric: `% of AI suggestions accepted`

## SpecFlow Critical User Flows (Must Pass)

1. New user creates project, lands in editor, starts writing immediately.
2. User invokes `Writer` on selection, receives paragraph diff, accepts/rejects per paragraph.
3. Agent requests extra context from another file; app asks permission; user can allow once or always.
4. User configures providers/API keys in Settings; connection test gives clear pass/fail.
5. User works offline in editor; AI actions are disabled with clear explanation.
6. User restores previous snapshot after a bad edit.
7. User opens Settings memory view and sees what each role has learned.

## Non-Goals for v1

- Team collaboration and shared workspaces
- Workflow automation / multi-agent pipelines
- Built-in export pipeline (docx/pdf)
- Paid feature gating and billing
- Cross-platform packaging (Windows/Linux)

## UI/Design Quality Requirements (HIG + VMark-Inspired)

- macOS interactions should align with Apple HIG conventions:
  - predictable panel behavior
  - clear focus states
  - conservative animation and transitions
  - native-feeling control density
- Typography requirements:
  - readable default writing font and adjustable size
  - explicit line-height and paragraph spacing controls optimized for long-form writing
  - clear hierarchy between document title/body/metadata text
- Spacing requirements:
  - consistent spacing scale for panels, cards, controls, and editor chrome
  - generous whitespace to avoid clutter and "chat-tool" feel
- Theme requirements:
  - system-aware light/dark mode
  - user-selectable override
  - custom editor background color option with contrast checks

Reference points:
- Apple Human Interface Guidelines (foundation for macOS interaction patterns)
- `vmark.app` writing UI benchmark (font readability and spacing quality target)

## AI Safety Boundary Requirements

- AI cannot directly execute arbitrary shell/OS actions.
- All AI-triggered operations must route through explicit Rust command allowlists.
- File operations are restricted to:
  - active project root (content files)
  - approved app-internal data stores (memory/settings/snapshots/metrics)
- Path traversal and outside-root writes must be blocked and tested.
- Destructive operations (delete/overwrite beyond current review flow) require explicit user action and confirmation.
- Cross-file context reads follow permission gating (ask each time unless user set always-allow).

## Task Checklist

- [x] Task 1: Bootstrap Tauri app skeleton and connect existing frontend
- [x] Task 2: Implement project creation/open flows and local markdown worktree APIs
- [x] Task 3: Implement Apple HIG-aligned desktop layout controls (foldable panes, toolbar toggle, markdown toggle)
- [x] Task 3b: Implement theme system (light/dark/custom background) and typography/spacing controls
- [x] Task 4: Implement Settings for providers, role-model mapping, encrypted API key storage, and connection tests
- [x] Task 5: Implement role-isolated context + automatic memory storage and readable memory UI
- [x] Task 6: Implement cross-file context permission gating with "Always allow"
- [x] Task 6b: Implement AI safety command boundary (allowlist + path sandbox + destructive-action guardrails)
- [x] Task 7: Enforce mandatory paragraph review and snapshot history (auto + manual + restore)
- [x] Task 8: Implement offline/online AI gating and success-metric instrumentation
- [x] Task 9: End-to-end verification, docs, and release packaging plan

### Task 1: Bootstrap Tauri App Skeleton and Connect Existing Frontend

**Files:**
- Create: `src-tauri/Cargo.toml`
- Create: `src-tauri/tauri.conf.json`
- Create: `src-tauri/build.rs`
- Create: `src-tauri/src/main.rs`
- Create: `src-tauri/src/lib.rs`
- Modify: `package.json`
- Modify: `README.md`
- Test: `tests/tauri-bootstrap.test.js`

**Step 1: Write failing test for Tauri presence and config values**

```js
test("tauri config exists and points to frontend dist", () => {
  const conf = JSON.parse(readFileSync("src-tauri/tauri.conf.json", "utf8"));
  assert.equal(conf.build.frontendDist, "../dist");
  assert.match(conf.build.devUrl, /^http:\/\/localhost:/);
});
```

**Step 2: Run test to verify it fails**

Run: `npm test -- tests/tauri-bootstrap.test.js`  
Expected: FAIL (`src-tauri/tauri.conf.json` missing)

**Step 3: Add minimal Tauri v2 app and npm scripts**

Add scripts:
- `tauri:dev`: `tauri dev`
- `tauri:build`: `tauri build`

**Step 4: Run test to verify it passes**

Run: `npm test -- tests/tauri-bootstrap.test.js`  
Expected: PASS

**Step 5: Commit**

```bash
git add src-tauri package.json README.md tests/tauri-bootstrap.test.js
git commit -m "feat(tauri): bootstrap desktop shell and config"
```

### Task 2: Implement Project Creation/Open Flows and Local Markdown Worktree APIs

**Files:**
- Create: `src-tauri/src/project.rs`
- Modify: `src-tauri/src/lib.rs`
- Create: `src-tauri/src/commands/project_commands.rs`
- Modify: `src/main.js`
- Create: `src/bridge/tauri-project.js`
- Test: `src-tauri/src/project.rs` (unit tests module)
- Test: `tests/project-bridge.test.js`

**Step 1: Write failing Rust test for project scaffold creation**

```rust
#[test]
fn creates_project_with_expected_files() {
  let root = tempdir().unwrap();
  create_project_scaffold(root.path(), "My Book").unwrap();
  assert!(root.path().join("My Book/.writeright/style.md").exists());
  assert!(root.path().join("My Book/draft.md").exists());
}
```

**Step 2: Run Rust test to verify RED**

Run: `cd src-tauri && cargo test project::tests::creates_project_with_expected_files`  
Expected: FAIL (missing module/function)

**Step 3: Implement commands**

Commands:
- `create_project(name, location)`
- `open_project(path)`
- `list_project_files(path)`
- `read_project_file(path, relative_path)`
- `write_project_file(path, relative_path, content)`

**Step 4: Run Rust + JS tests to verify GREEN**

Run:
- `cd src-tauri && cargo test project::tests`
- `npm test -- tests/project-bridge.test.js`

Expected: PASS

**Step 5: Commit**

```bash
git add src-tauri/src/project.rs src-tauri/src/commands/project_commands.rs src/main.js src/bridge/tauri-project.js tests/project-bridge.test.js
git commit -m "feat(project): add create/open project and file I/O commands"
```

### Task 3: Implement Apple HIG-Aligned v1 Desktop Layout Controls

**Files:**
- Create: `src/ui/layout-state.js`
- Modify: `src/index.html`
- Modify: `src/styles.css`
- Modify: `src/main.js`
- Test: `tests/layout-state.test.js`
- Test: `tests/ui-visual-contracts.test.js`

**Step 1: Write failing state tests**

Cover:
- left/right panel fold toggle
- toolbar show/hide
- markdown view toggle
- keyboard focus visibility + predictable tab order
- panel collapse/expand behavior consistency (no layout jump regressions)

**Step 2: Run test to verify RED**

Run: `npm test -- tests/layout-state.test.js`  
Expected: FAIL (missing exports)

**Step 3: Implement minimal state transitions + DOM wiring**

Use pure state reducers first, DOM adapters second.  
Apply Apple HIG-aligned interaction rules for:
- panel sizing and fold controls
- focus outlines
- control density and spacing rhythm

**Step 4: Run tests to verify GREEN**

Run: `npm test -- tests/layout-state.test.js tests/ui-state.test.js tests/ui-visual-contracts.test.js`  
Expected: PASS

**Step 5: Commit**

```bash
git add src/ui/layout-state.js src/index.html src/styles.css src/main.js tests/layout-state.test.js tests/ui-state.test.js tests/ui-visual-contracts.test.js
git commit -m "feat(ui): add hig-aligned foldable panes and editor visibility toggles"
```

### Task 3b: Implement Theme System + Typography/Spacing Controls

**Files:**
- Create: `src/ui/theme-state.js`
- Create: `src/ui/typography-state.js`
- Modify: `src/styles.css`
- Modify: `src/main.js`
- Modify: `src/index.html`
- Test: `tests/theme-state.test.js`
- Test: `tests/typography-state.test.js`

**Step 1: Write failing tests**

Cover:
- system/default theme resolution
- user overrides: light/dark/custom background
- contrast guard for custom backgrounds
- font size, line-height, and paragraph spacing settings persistence

**Step 2: Run tests to verify RED**

Run:
- `npm test -- tests/theme-state.test.js tests/typography-state.test.js`

Expected: FAIL

**Step 3: Implement theme and typography controls**

Requirements:
- theme controls exposed in Settings
- CSS variables as single source of truth
- spacing scale and font defaults tuned for long-form writing (inspired by `vmark.app` readability emphasis)

**Step 4: Run tests to verify GREEN**

Run:
- `npm test -- tests/theme-state.test.js tests/typography-state.test.js tests/ui-visual-contracts.test.js`

Expected: PASS

**Step 5: Commit**

```bash
git add src/ui/theme-state.js src/ui/typography-state.js src/index.html src/styles.css src/main.js tests/theme-state.test.js tests/typography-state.test.js tests/ui-visual-contracts.test.js
git commit -m "feat(ui): add themes and writing-focused typography controls"
```

### Task 4: Implement Settings for Providers, Models, Keys, and Connection Tests

**Files:**
- Create: `src-tauri/src/settings.rs`
- Create: `src-tauri/src/commands/settings_commands.rs`
- Modify: `src-tauri/src/lib.rs`
- Create: `src-tauri/src/providers.rs`
- Create: `src/bridge/tauri-settings.js`
- Create: `src/ui/settings-state.js`
- Modify: `src/main.js`
- Test: `src-tauri/src/settings.rs` (unit tests)
- Test: `tests/settings-state.test.js`

**Step 1: Write failing tests for settings persistence + role model mapping**

Rust test:
- save/load provider config by role

JS test:
- update role model (`writer`, `reviewer`, `grammar`)

**Step 2: Run tests to verify RED**

Run:
- `cd src-tauri && cargo test settings::tests`
- `npm test -- tests/settings-state.test.js`

Expected: FAIL

**Step 3: Implement settings + keychain integration**

Use `keyring` for API keys and JSON for non-secret settings.
Add command:
- `test_provider_connection(role)` returns structured pass/fail.

**Step 4: Run tests to verify GREEN**

Run same commands as Step 2.  
Expected: PASS

**Step 5: Commit**

```bash
git add src-tauri/src/settings.rs src-tauri/src/providers.rs src-tauri/src/commands/settings_commands.rs src/bridge/tauri-settings.js src/ui/settings-state.js src/main.js tests/settings-state.test.js
git commit -m "feat(settings): add provider config, secure key storage, and connection test"
```

### Task 5: Implement Role-Isolated Context + Automatic Memory

**Files:**
- Create: `src-tauri/src/memory.rs`
- Create: `src-tauri/src/commands/memory_commands.rs`
- Modify: `src-tauri/src/lib.rs`
- Create: `src/bridge/tauri-memory.js`
- Create: `src/core/context-builder.js`
- Modify: `src/main.js`
- Test: `src-tauri/src/memory.rs` (unit tests)
- Test: `tests/context-builder.test.js`

**Step 1: Write failing tests**

Cover:
- memory separated by project + role
- automatic append after each AI interaction
- memory list readable for Settings UI

**Step 2: Run tests to verify RED**

Run:
- `cd src-tauri && cargo test memory::tests`
- `npm test -- tests/context-builder.test.js`

Expected: FAIL

**Step 3: Implement memory store and context assembly**

Store in app data SQLite:
- `memory_events(project_id, role, content, created_at)`

**Step 4: Run tests to verify GREEN**

Run same commands as Step 2.  
Expected: PASS

**Step 5: Commit**

```bash
git add src-tauri/src/memory.rs src-tauri/src/commands/memory_commands.rs src/bridge/tauri-memory.js src/core/context-builder.js src/main.js tests/context-builder.test.js
git commit -m "feat(memory): add role-scoped auto memory and readable memory APIs"
```

### Task 6: Implement Cross-File Context Permission Gating

**Files:**
- Create: `src/ui/permission-state.js`
- Modify: `src/main.js`
- Modify: `src/index.html`
- Modify: `src/styles.css`
- Create: `src-tauri/src/permissions.rs`
- Create: `src-tauri/src/commands/permission_commands.rs`
- Modify: `src-tauri/src/lib.rs`
- Test: `tests/permission-state.test.js`
- Test: `src-tauri/src/permissions.rs` (unit tests)

**Step 1: Write failing tests**

Cover:
- per-request prompt shown
- allow once
- always allow per project+role

**Step 2: Run tests to verify RED**

Run:
- `npm test -- tests/permission-state.test.js`
- `cd src-tauri && cargo test permissions::tests`

Expected: FAIL

**Step 3: Implement permission store + prompt UI**

Permission key:
- `(project_id, role, permission_type="cross_file_read")`

**Step 4: Run tests to verify GREEN**

Run same commands as Step 2.  
Expected: PASS

**Step 5: Commit**

```bash
git add src/ui/permission-state.js src/main.js src/index.html src/styles.css src-tauri/src/permissions.rs src-tauri/src/commands/permission_commands.rs tests/permission-state.test.js
git commit -m "feat(permissions): gate cross-file reads with allow-once and always-allow"
```

### Task 6b: Implement AI Safety Command Boundary

**Files:**
- Create: `src-tauri/src/safety.rs`
- Create: `src-tauri/src/commands/safety_commands.rs`
- Modify: `src-tauri/src/lib.rs`
- Modify: `src-tauri/src/project.rs`
- Modify: `src-tauri/src/commands/project_commands.rs`
- Test: `src-tauri/src/safety.rs` (unit tests)
- Test: `tests/safety-boundary.test.js`

**Step 1: Write failing tests**

Cover:
- disallow path traversal outside project root
- disallow AI-triggered command calls outside explicit allowlist
- destructive write attempts blocked without explicit review-apply path

**Step 2: Run tests to verify RED**

Run:
- `cd src-tauri && cargo test safety::tests`
- `npm test -- tests/safety-boundary.test.js`

Expected: FAIL

**Step 3: Implement safety layer**

Implement:
- centralized allowlist for AI-accessible backend operations
- path canonicalization + root boundary checks
- explicit user-intent guards for destructive operations

**Step 4: Run tests to verify GREEN**

Run same commands as Step 2.  
Expected: PASS

**Step 5: Commit**

```bash
git add src-tauri/src/safety.rs src-tauri/src/commands/safety_commands.rs src-tauri/src/lib.rs src-tauri/src/project.rs src-tauri/src/commands/project_commands.rs tests/safety-boundary.test.js
git commit -m "feat(safety): enforce ai command allowlist and filesystem boundaries"
```

### Task 7: Enforce Mandatory Paragraph Review + Snapshot History

**Files:**
- Modify: `src/ui/editor-state.js`
- Create: `src-tauri/src/snapshots.rs`
- Create: `src-tauri/src/commands/snapshot_commands.rs`
- Modify: `src-tauri/src/lib.rs`
- Create: `src/bridge/tauri-snapshots.js`
- Modify: `src/main.js`
- Test: `tests/ui-state.test.js`
- Test: `src-tauri/src/snapshots.rs` (unit tests)

**Step 1: Write failing tests**

Cover:
- no direct AI apply without review
- autosnapshot on applied AI change
- manual save point
- restore snapshot

**Step 2: Run tests to verify RED**

Run:
- `npm test -- tests/ui-state.test.js`
- `cd src-tauri && cargo test snapshots::tests`

Expected: FAIL

**Step 3: Implement snapshot APIs**

Schema:
- `snapshots(id, project_id, file_path, content, reason, created_at)`

**Step 4: Run tests to verify GREEN**

Run same commands as Step 2.  
Expected: PASS

**Step 5: Commit**

```bash
git add src/ui/editor-state.js src/main.js src-tauri/src/snapshots.rs src-tauri/src/commands/snapshot_commands.rs src/bridge/tauri-snapshots.js tests/ui-state.test.js
git commit -m "feat(review): enforce accept-reject workflow and snapshot restore"
```

### Task 8: Implement Offline/Online AI Gating + Acceptance Metric

**Files:**
- Create: `src/core/metrics.js`
- Modify: `src/main.js`
- Create: `src-tauri/src/metrics.rs`
- Create: `src-tauri/src/commands/metrics_commands.rs`
- Modify: `src-tauri/src/lib.rs`
- Test: `tests/metrics.test.js`
- Test: `src-tauri/src/metrics.rs` (unit tests)

**Step 1: Write failing tests**

Cover:
- AI action blocked while offline
- metric counters update:
  - suggestion_created
  - suggestion_accepted
  - suggestion_rejected
- acceptance ratio query

**Step 2: Run tests to verify RED**

Run:
- `npm test -- tests/metrics.test.js`
- `cd src-tauri && cargo test metrics::tests`

Expected: FAIL

**Step 3: Implement gating + instrumentation**

Acceptance ratio:
- `accepted / (accepted + rejected)` per project and date range.

**Step 4: Run tests to verify GREEN**

Run same commands as Step 2.  
Expected: PASS

**Step 5: Commit**

```bash
git add src/core/metrics.js src/main.js src-tauri/src/metrics.rs src-tauri/src/commands/metrics_commands.rs tests/metrics.test.js
git commit -m "feat(metrics): add offline ai gating and suggestion acceptance instrumentation"
```

### Task 9: End-to-End Verification, Docs, and Packaging Plan

**Files:**
- Modify: `README.md`
- Create: `docs/2026-03-04-tauri-v1-runbook.md`
- Modify: `docs/plans/2026-03-04-feat-tauri-writeright-v1-plan.md` (checklist/status)

**Step 1: Add runbook for non-technical users + developer setup**

Include:
- app startup flow
- settings/provider setup
- project creation and writing loop
- permission/memory explanation

**Step 2: Run full verification**

Run:
- `npm test`
- `cd src-tauri && cargo test`
- `npm run build`
- `npm run tauri:build`

Expected:
- all tests pass
- desktop package build succeeds for macOS.

Execution note (2026-03-04):
- `npm test`: pass
- `npm run build`: pass
- `source ~/.zshrc && cd src-tauri && cargo test`: pass
- `source ~/.zshrc && npm run tauri:build`: pass

**Step 3: Mark plan complete**

Set:
- checklist items `[x]`
- `status: completed`

**Step 4: Commit**

```bash
git add README.md docs/2026-03-04-tauri-v1-runbook.md docs/plans/2026-03-04-feat-tauri-writeright-v1-plan.md
git commit -m "docs(release): add tauri v1 runbook and finalize plan completion"
```

## Delivery Acceptance Criteria

- User can create a project without terminal usage.
- User can write and save markdown content locally.
- UI behavior and control ergonomics are aligned with Apple HIG expectations for macOS desktop apps.
- User can configure visual themes: light, dark, and custom background color.
- User can configure writing typography settings (font size/line height/paragraph spacing) from Settings.
- User can configure providers and role-model mapping from Settings.
- API keys are stored encrypted locally.
- AI actions are explicit only and blocked offline.
- Every AI edit is reviewed with paragraph-level accept/reject.
- Cross-file context access requires permission with "Always allow" support.
- AI-triggered operations are bounded by backend command allowlists and project-root filesystem sandboxing.
- Agent memory is automatically collected and readable in Settings.
- Snapshot restore works from auto and manual save points.
- Metric `% AI suggestions accepted` is queryable in-app.

## Risks and Mitigations

- **Risk:** Tauri + provider SDK complexity causes integration churn.  
  **Mitigation:** Keep provider calls behind one Rust trait and mock in tests first.

- **Risk:** UI quality misses native-feeling macOS expectations.  
  **Mitigation:** Add explicit HIG visual/interaction contract tests and checklist review before release.

- **Risk:** Keychain behaviors differ across macOS machines.  
  **Mitigation:** Add deterministic fallback error messages and setup diagnostics.

- **Risk:** Permission prompts create friction.  
  **Mitigation:** "Always allow" with clear scope label (project + role).

- **Risk:** AI operation surface becomes too broad and unsafe.  
  **Mitigation:** Centralized safety layer with tested allowlist + canonical path boundary checks.

- **Risk:** Memory quality feels opaque.  
  **Mitigation:** Readable memory list with timestamp + source interaction.

## Execution Handoff

Plan complete and saved to `docs/plans/2026-03-04-feat-tauri-writeright-v1-plan.md`.

Two execution options:
1. **Subagent-Driven (this session)** - I dispatch fresh subagent per task, review between tasks, fast iteration.
2. **Parallel Session (separate)** - Open a new session and execute with `superpowers:executing-plans`.
