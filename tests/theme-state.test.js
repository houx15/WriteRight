import test from "node:test";
import assert from "node:assert/strict";

import {
  createThemeState,
  getResolvedTheme,
  setCustomBackground,
  setThemeMode,
} from "../src/ui/theme-state.js";

test("system theme follows system preference", () => {
  const state = createThemeState({ mode: "system", systemPreference: "dark" });
  assert.equal(getResolvedTheme(state).mode, "dark");
});

test("custom background with strong contrast is accepted", () => {
  let state = createThemeState({ mode: "custom", systemPreference: "light" });
  state = setCustomBackground(state, "#101820");
  assert.equal(state.customBackground, "#101820");
  assert.equal(state.lastError, null);
});

test("custom background with weak contrast is rejected", () => {
  let state = createThemeState({ mode: "custom", systemPreference: "light" });
  state = setCustomBackground(state, "#8a8a8a");
  assert.match(state.lastError, /contrast/i);
});

test("explicit light and dark override system", () => {
  let state = createThemeState({ mode: "system", systemPreference: "dark" });
  state = setThemeMode(state, "light");
  assert.equal(getResolvedTheme(state).mode, "light");
});
