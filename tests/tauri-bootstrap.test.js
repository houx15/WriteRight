import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("tauri config exists and points to frontend dist", () => {
  const configPath = "src-tauri/tauri.conf.json";
  assert.equal(fs.existsSync(configPath), true, "missing src-tauri/tauri.conf.json");

  const conf = JSON.parse(fs.readFileSync(configPath, "utf8"));
  assert.equal(conf.build.frontendDist, "../dist");
  assert.match(conf.build.devUrl, /^http:\/\/localhost:/);
});

