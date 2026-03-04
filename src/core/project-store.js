import fs from "node:fs/promises";
import path from "node:path";

import { normalizeStyleRules } from "./style-rules.js";

const STYLE_CONFIG_RELATIVE_PATH = ".writeright/style.json";

function resolveSafePath(rootDir, relativePath) {
  const candidate = path.resolve(rootDir, relativePath);
  const normalizedRoot = path.resolve(rootDir);
  const relative = path.relative(normalizedRoot, candidate);
  const isOutsideRoot = relative.startsWith("..") || path.isAbsolute(relative);
  if (isOutsideRoot) {
    throw new Error(`path must stay inside project root: ${relativePath}`);
  }
  return candidate;
}

async function walkMarkdownFiles(directory, rootDir) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    if (entry.name === ".writeright") {
      continue;
    }

    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      const nestedFiles = await walkMarkdownFiles(absolutePath, rootDir);
      files.push(...nestedFiles);
      continue;
    }

    if (entry.isFile() && entry.name.toLowerCase().endsWith(".md")) {
      files.push({
        name: entry.name,
        path: path.relative(rootDir, absolutePath),
      });
    }
  }

  return files;
}

export async function listProjectMarkdownFiles(rootDir) {
  const files = await walkMarkdownFiles(rootDir, rootDir);
  return files.sort((left, right) => left.path.localeCompare(right.path));
}

export async function readProjectFile(rootDir, relativePath) {
  const filePath = resolveSafePath(rootDir, relativePath);
  return fs.readFile(filePath, "utf8");
}

export async function writeProjectFile(rootDir, relativePath, content) {
  const filePath = resolveSafePath(rootDir, relativePath);
  await fs.writeFile(filePath, content, "utf8");
}

export async function loadProject(rootDir) {
  const files = await listProjectMarkdownFiles(rootDir);
  let rawStyleRules = {};

  try {
    const stylePath = resolveSafePath(rootDir, STYLE_CONFIG_RELATIVE_PATH);
    const styleFile = await fs.readFile(stylePath, "utf8");
    rawStyleRules = JSON.parse(styleFile);
  } catch (error) {
    rawStyleRules = {};
  }

  return {
    name: path.basename(rootDir),
    rootDir,
    files,
    styleRules: normalizeStyleRules(rawStyleRules),
  };
}
