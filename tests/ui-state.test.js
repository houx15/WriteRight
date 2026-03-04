import test from "node:test";
import assert from "node:assert/strict";

import {
  applyReviewDecision,
  applyReviewedChanges,
  createEditorState,
  createRewriteRequest,
  setEditorText,
  switchFile,
} from "../src/ui/editor-state.js";

function createProjectFixture() {
  return {
    name: "sample-project",
    styleRules: {
      voice: "focused",
      audience: "writers",
      rules: ["Use active voice"],
    },
    files: [
      { path: "chapter-01.md", content: "Hello world.\n\nSecond paragraph." },
      { path: "chapter-02.md", content: "Another file." },
    ],
  };
}

test("createEditorState selects first file by default", () => {
  const state = createEditorState(createProjectFixture());
  assert.equal(state.currentFilePath, "chapter-01.md");
  assert.match(state.editorText, /Hello world/);
});

test("switchFile updates current file and editor text", () => {
  const start = createEditorState(createProjectFixture());
  const next = switchFile(start, "chapter-02.md");
  assert.equal(next.currentFilePath, "chapter-02.md");
  assert.equal(next.editorText, "Another file.");
});

test("createRewriteRequest with empty selection records validation error", () => {
  const start = createEditorState(createProjectFixture());
  const next = createRewriteRequest(start, {
    selectionStart: 0,
    selectionEnd: 0,
    instruction: "Make this concise",
  });

  assert.equal(next.activeReview, null);
  assert.match(next.lastError, /Select text before requesting an AI rewrite/);
});

test("applyReviewedChanges accepts a paragraph rewrite", () => {
  const start = setEditorText(
    createEditorState(createProjectFixture()),
    "This sentence is long.\n\nKeep this paragraph.",
  );
  const rewritten = createRewriteRequest(start, {
    selectionStart: 0,
    selectionEnd: 21,
    instruction: "Make this concise",
    rewriteSelection: () => "Short sentence.",
  });

  const changed = rewritten.activeReview.changes.find((change) => change.type === "modified");
  const decided = applyReviewDecision(rewritten, changed.id, "accept");
  const applied = applyReviewedChanges(decided);

  assert.equal(applied.editorText, "Short sentence.\n\nKeep this paragraph.");
  assert.equal(applied.activeReview, null);
});

test("applyReviewedChanges is blocked until all changes are explicitly reviewed", () => {
  const start = setEditorText(
    createEditorState(createProjectFixture()),
    "First paragraph.\n\nSecond paragraph.",
  );
  const rewritten = createRewriteRequest(start, {
    selectionStart: 0,
    selectionEnd: 16,
    instruction: "Make this concise",
    rewriteSelection: () => "Short.",
  });

  const blocked = applyReviewedChanges(rewritten);
  assert.equal(blocked.activeReview !== null, true);
  assert.match(blocked.lastError, /review all pending changes/i);
});
