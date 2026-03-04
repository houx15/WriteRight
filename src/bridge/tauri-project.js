function resolveInvoke() {
  const globalInvoke =
    globalThis.__TAURI__?.core?.invoke ??
    globalThis.__TAURI_INTERNALS__?.invoke ??
    globalThis.__WRITERIGHT_TAURI_INVOKE__;

  if (typeof globalInvoke !== "function") {
    return null;
  }

  return globalInvoke;
}

async function call(command, payload) {
  const invoke = resolveInvoke();
  if (!invoke) {
    throw new Error("Tauri invoke is unavailable in this runtime.");
  }
  return invoke(command, payload);
}

export function isTauriRuntime() {
  return resolveInvoke() !== null;
}

export function createProject(name, location) {
  return call("create_project", { name, location });
}

export function openProject(path) {
  return call("open_project", { path });
}

export function listProjectFiles(path) {
  return call("list_project_files", { path });
}

export function readProjectFile(path, relativePath) {
  return call("read_project_file", { path, relativePath });
}

export function writeProjectFile(path, relativePath, content, options = {}) {
  return call("write_project_file", {
    path,
    relativePath,
    content,
    isAiWrite: options.isAiWrite,
    hasReviewApproval: options.hasReviewApproval,
  });
}
