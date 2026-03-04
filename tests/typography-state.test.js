import test from "node:test";
import assert from "node:assert/strict";

import {
  createTypographyState,
  setFontSize,
  setLineHeight,
  setParagraphSpacing,
  toTypographyCssVars,
} from "../src/ui/typography-state.js";

test("font size, line-height, and paragraph spacing are clamped to safe ranges", () => {
  let state = createTypographyState();
  state = setFontSize(state, 30);
  state = setLineHeight(state, 3);
  state = setParagraphSpacing(state, 2.4);

  assert.equal(state.fontSize, 24);
  assert.equal(state.lineHeight, 2.2);
  assert.equal(state.paragraphSpacing, 2);
});

test("typography state converts to css vars", () => {
  let state = createTypographyState();
  state = setFontSize(state, 18);
  state = setLineHeight(state, 1.6);
  state = setParagraphSpacing(state, 1.2);

  assert.deepEqual(toTypographyCssVars(state), {
    "--editor-font-size": "18px",
    "--editor-line-height": "1.6",
    "--paragraph-spacing": "1.2em",
  });
});

