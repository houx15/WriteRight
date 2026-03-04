# WriteRight v1 Runbook (macOS)

## 1. First-Time Setup

1. Install Node.js 20+.
2. Install Rust (`cargo`) for desktop builds.
3. In project root, run:

```bash
npm install
```

## 2. Start the App

Development web shell:

```bash
npm run dev
```

Desktop (Tauri):

```bash
npm run tauri:dev
```

## 3. Writer Workflow

1. Open or create a project.
2. Write in the center editor.
3. Select text and request rewrite from the right agent panel.
4. Review each paragraph diff:
   - Accept
   - Reject
5. Apply only after all paragraph decisions are made.

## 4. Settings Workflow

1. Click `Settings` in the top bar.
2. Configure role models:
   - `writer`
   - `reviewer`
   - `grammar`
3. Configure provider endpoint + compatibility.
4. Save API key (desktop runtime).
5. Run writer connection test.

## 5. Permissions and Memory

- When the agent requests cross-file context, the app prompts permission.
- User can:
  - allow once
  - deny
  - set always allow for current project+role
- Memory is stored per project+role and visible in Settings.

## 6. Snapshots and Recovery

- Auto snapshot is created when AI-reviewed changes are applied.
- Manual save point can be created from editor toolbar.
- Restore a previous snapshot from the toolbar selector.

## 7. Offline Behavior

- Writing and editing remain available offline.
- AI actions are blocked offline with a clear message.

## 8. Verification Checklist

Run:

```bash
npm test
npm run build
npm run tauri:build
```

Expected:

- Node tests pass.
- Frontend build passes.
- Tauri desktop build passes when Rust toolchain is installed.

