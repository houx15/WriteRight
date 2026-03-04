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

export function createSnapshot(projectId, filePath, content, reason) {
  return call("create_snapshot", { projectId, filePath, content, reason });
}

export function listSnapshots(projectId, filePath) {
  return call("list_snapshots", { projectId, filePath });
}

export function restoreSnapshot(snapshotId) {
  return call("restore_snapshot", { snapshotId });
}

