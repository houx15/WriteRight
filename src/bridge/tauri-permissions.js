function resolveInvoke() {
  return (
    globalThis.__TAURI__?.core?.invoke ??
    globalThis.__TAURI_INTERNALS__?.invoke ??
    globalThis.__WRITERIGHT_TAURI_INVOKE__ ??
    null
  );
}

async function call(command, payload) {
  const invoke = resolveInvoke();
  if (!invoke) {
    throw new Error("Tauri invoke is unavailable in this runtime.");
  }
  return invoke(command, payload);
}

export function getCrossFilePermission(projectId, role) {
  return call("get_cross_file_permission", { projectId, role });
}

export function setCrossFilePermission(projectId, role, alwaysAllow) {
  return call("set_cross_file_permission", { projectId, role, alwaysAllow });
}

