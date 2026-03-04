import test from "node:test";
import assert from "node:assert/strict";

import { buildAgentContext } from "../src/core/ai-context.js";

test("buildAgentContext includes style constraints and file context", () => {
  const context = buildAgentContext({
    projectName: "WriteRight Sample",
    currentFilePath: "chapter-01.md",
    currentText: "Original text",
    selectedText: "Original",
    request: "Rewrite this to be more concise",
    styleRules: {
      voice: "precise and warm",
      audience: "founders",
      rules: ["Avoid hype", "Prefer concrete verbs"],
    },
  });

  assert.match(context.systemPrompt, /precise and warm/);
  assert.match(context.systemPrompt, /Avoid hype/);
  assert.match(context.userPrompt, /chapter-01\.md/);
  assert.match(context.userPrompt, /Rewrite this to be more concise/);
});
