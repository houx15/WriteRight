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

export function loadSettings() {
  return call("load_settings", {});
}

export function saveSettings(settings) {
  return call("save_settings", { settings });
}

export function setProviderApiKey(providerId, apiKey) {
  return call("set_provider_api_key", { providerId, apiKey });
}

export function testProviderConnection(role) {
  return call("test_provider_connection", { role });
}

