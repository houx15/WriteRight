import test from "node:test";
import assert from "node:assert/strict";

import {
  createLayoutState,
  toggleLeftPane,
  toggleMarkdownView,
  toggleRightPane,
  toggleToolbar,
} from "../src/ui/layout-state.js";

test("left and right pane toggles are stable", () => {
  let state = createLayoutState();
  state = toggleLeftPane(state);
  assert.equal(state.leftPaneCollapsed, true);
  state = toggleRightPane(state);
  assert.equal(state.rightPaneCollapsed, true);
  state = toggleLeftPane(state);
  assert.equal(state.leftPaneCollapsed, false);
});

test("toolbar and markdown toggles update independent flags", () => {
  let state = createLayoutState();
  state = toggleToolbar(state);
  assert.equal(state.toolbarHidden, true);
  state = toggleMarkdownView(state);
  assert.equal(state.markdownViewEnabled, true);
  assert.equal(state.toolbarHidden, true);
});

