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

export function appendMemoryEvent(projectId, role, content) {
  return call("append_memory_event", { projectId, role, content });
}

export function listMemoryEvents(projectId, role) {
  return call("list_memory_events", { projectId, role });
}

