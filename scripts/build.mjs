import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const sourceDir = path.join(rootDir, "src");
const distDir = path.join(rootDir, "dist");

async function copyTree(sourcePath, targetPath) {
  const stat = await fs.stat(sourcePath);
  if (stat.isDirectory()) {
    await fs.mkdir(targetPath, { recursive: true });
    const entries = await fs.readdir(sourcePath);
    await Promise.all(
      entries.map((entry) =>
        copyTree(path.join(sourcePath, entry), path.join(targetPath, entry)),
      ),
    );
    return;
  }

  await fs.copyFile(sourcePath, targetPath);
}

async function build() {
  await fs.rm(distDir, { recursive: true, force: true });
  await fs.mkdir(distDir, { recursive: true });
  await copyTree(sourceDir, distDir);

  console.log("Build completed: copied src/* to dist/");
}

build().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
