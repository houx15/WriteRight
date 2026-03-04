import test from "node:test";
import assert from "node:assert/strict";

import {
  createPermissionState,
  getPermissionDecision,
  recordPermissionPromptShown,
  setAlwaysAllow,
} from "../src/ui/permission-state.js";

test("permission prompt is tracked per project and role", () => {
  let state = createPermissionState();
  state = recordPermissionPromptShown(state, {
    projectId: "book-a",
    role: "writer",
    permissionType: "cross_file_read",
  });

  const decision = getPermissionDecision(state, {
    projectId: "book-a",
    role: "writer",
    permissionType: "cross_file_read",
  });

  assert.equal(decision.promptCount, 1);
  assert.equal(decision.alwaysAllow, false);
});

test("always allow grants future reads without prompt", () => {
  let state = createPermissionState();
  state = setAlwaysAllow(state, {
    projectId: "book-a",
    role: "writer",
    permissionType: "cross_file_read",
    value: true,
  });

  const decision = getPermissionDecision(state, {
    projectId: "book-a",
    role: "writer",
    permissionType: "cross_file_read",
  });

  assert.equal(decision.alwaysAllow, true);
});

