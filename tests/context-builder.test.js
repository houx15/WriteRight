import test from "node:test";
import assert from "node:assert/strict";

import {
  appendMemoryEvent,
  buildRoleContext,
  createMemoryStore,
  listReadableMemory,
} from "../src/core/context-builder.js";

test("memory is isolated by project and role", () => {
  const store = createMemoryStore();
  appendMemoryEvent(store, {
    projectId: "book-a",
    role: "writer",
    content: "Use concise metaphors.",
  });
  appendMemoryEvent(store, {
    projectId: "book-a",
    role: "reviewer",
    content: "Track claim consistency.",
  });
  appendMemoryEvent(store, {
    projectId: "book-b",
    role: "writer",
    content: "Avoid rhetorical questions.",
  });

  const writerContext = buildRoleContext(store, { projectId: "book-a", role: "writer" });
  assert.equal(writerContext.length, 1);
  assert.match(writerContext[0].content, /concise metaphors/);
});

test("listReadableMemory includes timestamp and content", () => {
  const store = createMemoryStore();
  appendMemoryEvent(store, {
    projectId: "book-a",
    role: "writer",
    content: "Prefer active voice.",
    createdAt: "2026-03-04T10:20:30.000Z",
  });

  const rows = listReadableMemory(store, { projectId: "book-a", role: "writer" });
  assert.match(rows[0], /\[2026-03-04/);
  assert.match(rows[0], /Prefer active voice/);
});

