import path from "node:path";

const ALLOWED_AI_COMMANDS = new Set([
  "list_project_files",
  "read_project_file",
  "write_project_file",
  "append_memory_event",
  "list_memory_events",
]);

function normalizeRoot(projectRoot) {
  return path.resolve(projectRoot);
}

export function assertInsideProjectRoot(projectRoot, relativePath) {
  const root = normalizeRoot(projectRoot);
  const candidate = path.resolve(root, relativePath);
  const relative = path.relative(root, candidate);
  if (relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new Error("path must stay inside project root");
  }
  return candidate;
}

export function assertAllowlistedCommand(command) {
  if (!ALLOWED_AI_COMMANDS.has(command)) {
    throw new Error("ai command is outside allowlist");
  }
  return true;
}

export function assertReviewApprovedForDestructiveWrite({
  previousContent,
  nextContent,
  hasReviewApproval,
}) {
  const before = String(previousContent ?? "");
  const after = String(nextContent ?? "");
  const destructive = after.length < before.length;
  if (destructive && !hasReviewApproval) {
    throw new Error("destructive write requires explicit review approval");
  }
  return true;
}

