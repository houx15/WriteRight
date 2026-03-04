import test from "node:test";
import assert from "node:assert/strict";

import {
  assertAllowlistedCommand,
  assertInsideProjectRoot,
  assertReviewApprovedForDestructiveWrite,
} from "../src/core/safety-boundary.js";

test("disallow path traversal outside project root", () => {
  assert.throws(() => {
    assertInsideProjectRoot("/tmp/project", "../outside.md");
  }, /inside project root/);
});

test("disallow ai-triggered operations outside allowlist", () => {
  assert.throws(() => {
    assertAllowlistedCommand("run_shell");
  }, /allowlist/);
});

test("destructive writes require explicit review approval", () => {
  assert.throws(() => {
    assertReviewApprovedForDestructiveWrite({
      previousContent: "A\n\nB",
      nextContent: "A",
      hasReviewApproval: false,
    });
  }, /review approval/);
});

