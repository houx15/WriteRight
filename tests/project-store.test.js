import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import {
  listProjectMarkdownFiles,
  loadProject,
  readProjectFile,
  writeProjectFile,
} from "../src/core/project-store.js";

async function createTempProject() {
  const tempRoot = await fs.mkdtemp(path.join(os.tmpdir(), "writeright-project-"));
  await fs.mkdir(path.join(tempRoot, ".writeright"), { recursive: true });
  await fs.writeFile(path.join(tempRoot, "intro.md"), "# Intro\n\nhello");
  await fs.writeFile(path.join(tempRoot, "notes.txt"), "ignore me");
  await fs.writeFile(
    path.join(tempRoot, ".writeright/style.json"),
    JSON.stringify(
      {
        voice: "focused",
        audience: "operators",
        rules: ["one idea per paragraph"],
      },
      null,
      2,
    ),
  );
  return tempRoot;
}

test("listProjectMarkdownFiles returns markdown files only", async () => {
  const projectRoot = await createTempProject();
  const files = await listProjectMarkdownFiles(projectRoot);
  assert.deepEqual(files.map((file) => file.path), ["intro.md"]);
});

test("readProjectFile and writeProjectFile update markdown content", async () => {
  const projectRoot = await createTempProject();
  await writeProjectFile(projectRoot, "intro.md", "# Intro\n\nupdated");
  const content = await readProjectFile(projectRoot, "intro.md");
  assert.equal(content, "# Intro\n\nupdated");
});

test("loadProject loads style rules and markdown file list", async () => {
  const projectRoot = await createTempProject();
  const project = await loadProject(projectRoot);

  assert.equal(project.styleRules.voice, "focused");
  assert.equal(project.files.length, 1);
  assert.equal(project.files[0].path, "intro.md");
});
