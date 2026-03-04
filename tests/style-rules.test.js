import test from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_STYLE_RULES,
  normalizeStyleRules,
  validateStyleRules,
  formatStyleSummary,
} from "../src/core/style-rules.js";

test("normalizeStyleRules falls back to defaults", () => {
  const rules = normalizeStyleRules({});
  assert.equal(rules.voice, DEFAULT_STYLE_RULES.voice);
  assert.equal(rules.audience, DEFAULT_STYLE_RULES.audience);
  assert.deepEqual(rules.rules, DEFAULT_STYLE_RULES.rules);
});

test("validateStyleRules reports missing required fields", () => {
  const result = validateStyleRules({ voice: "", audience: "", rules: [] });
  assert.equal(result.valid, false);
  assert.equal(result.errors.length >= 2, true);
});

test("formatStyleSummary renders a compact summary", () => {
  const summary = formatStyleSummary(
    normalizeStyleRules({
      voice: "precise and warm",
      audience: "founders",
      rules: ["Use active voice", "Prefer concrete nouns"],
    }),
  );

  assert.match(summary, /Voice: precise and warm/);
  assert.match(summary, /Audience: founders/);
  assert.match(summary, /Use active voice/);
});
