import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";

test("index.html includes fold and view toggle controls", async () => {
  const html = await fs.readFile("src/index.html", "utf8");
  assert.match(html, /id="leftPaneToggle"/);
  assert.match(html, /id="rightPaneToggle"/);
  assert.match(html, /id="toolbarToggle"/);
  assert.match(html, /id="markdownToggle"/);
});

test("styles include focus-visible and collapsed pane contracts", async () => {
  const css = await fs.readFile("src/styles.css", "utf8");
  assert.match(css, /:focus-visible/);
  assert.match(css, /\.shell\.left-collapsed/);
  assert.match(css, /\.shell\.right-collapsed/);
});

