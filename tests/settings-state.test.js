import test from "node:test";
import assert from "node:assert/strict";

import {
  createSettingsState,
  setProviderConfig,
  setRoleModel,
} from "../src/ui/settings-state.js";

test("setRoleModel updates writer, reviewer, and grammar role model selections", () => {
  let state = createSettingsState();
  state = setRoleModel(state, "writer", "openai:gpt-5");
  state = setRoleModel(state, "reviewer", "anthropic:claude-opus-4");
  state = setRoleModel(state, "grammar", "gemini:2.5-pro");

  assert.equal(state.roleModels.writer, "openai:gpt-5");
  assert.equal(state.roleModels.reviewer, "anthropic:claude-opus-4");
  assert.equal(state.roleModels.grammar, "gemini:2.5-pro");
});

test("setProviderConfig stores provider endpoint and compatibility type", () => {
  let state = createSettingsState();
  state = setProviderConfig(state, "openai-compatible", {
    baseUrl: "https://api.openai-like.local/v1",
    compatibility: "openai",
  });

  assert.equal(state.providers["openai-compatible"].compatibility, "openai");
  assert.match(state.providers["openai-compatible"].baseUrl, /openai-like/);
});

