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

export function recordMetric(projectId, metricKey) {
  return call("record_metric", { projectId, metricKey });
}

export function getAcceptanceRatio(projectId) {
  return call("get_acceptance_ratio", { projectId });
}

