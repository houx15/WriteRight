import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

test("project bootstrap files exist", () => {
  const requiredPaths = [
    "package.json",
    "scripts/build.mjs",
    "scripts/dev.mjs",
    "src/index.html",
    "src/styles.css",
    "src/main.js",
    "sample-project/chapter-01.md",
    "sample-project/chapter-02.md",
    "sample-project/.writeright/style.json",
  ];

  for (const requiredPath of requiredPaths) {
    const absolutePath = path.join(rootDir, requiredPath);
    assert.equal(
      fs.existsSync(absolutePath),
      true,
      `missing required file: ${requiredPath}`,
    );
  }
});
