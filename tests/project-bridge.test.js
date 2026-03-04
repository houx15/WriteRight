import test from "node:test";
import assert from "node:assert/strict";

import {
  createProject,
  isTauriRuntime,
  listProjectFiles,
  openProject,
  readProjectFile,
  writeProjectFile,
} from "../src/bridge/tauri-project.js";

function withMockInvoke(mockInvoke, fn) {
  const previous = globalThis.__WRITERIGHT_TAURI_INVOKE__;
  globalThis.__WRITERIGHT_TAURI_INVOKE__ = mockInvoke;
  return Promise.resolve()
    .then(fn)
    .finally(() => {
      if (previous === undefined) {
        delete globalThis.__WRITERIGHT_TAURI_INVOKE__;
      } else {
        globalThis.__WRITERIGHT_TAURI_INVOKE__ = previous;
      }
    });
}

test("isTauriRuntime is false when invoke is missing", () => {
  delete globalThis.__WRITERIGHT_TAURI_INVOKE__;
  assert.equal(isTauriRuntime(), false);
});

test("project bridge routes to tauri invoke with expected command names", async () => {
  const calls = [];
  await withMockInvoke(async (command, payload) => {
    calls.push({ command, payload });
    return { ok: true };
  }, async () => {
    assert.equal(isTauriRuntime(), true);
    await createProject("My Book", "/tmp");
    await openProject("/tmp/My Book");
    await listProjectFiles("/tmp/My Book");
    await readProjectFile("/tmp/My Book", "draft.md");
    await writeProjectFile("/tmp/My Book", "draft.md", "hello");
  });

  assert.deepEqual(
    calls.map((call) => call.command),
    [
      "create_project",
      "open_project",
      "list_project_files",
      "read_project_file",
      "write_project_file",
    ],
  );
});

