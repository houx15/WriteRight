use crate::providers;
use keyring::Entry;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;
use std::fs;
use std::path::{Path, PathBuf};

const SERVICE_NAME: &str = "WriteRight";
const SETTINGS_FILE_NAME: &str = "settings.json";

#[derive(Debug, Clone, Serialize, Deserialize, Default)]
#[serde(rename_all = "camelCase")]
pub struct ProviderConfig {
    pub base_url: Option<String>,
    pub compatibility: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppSettings {
    pub providers: HashMap<String, ProviderConfig>,
    pub role_models: HashMap<String, String>,
}

impl Default for AppSettings {
    fn default() -> Self {
        let mut role_models = HashMap::new();
        role_models.insert("writer".to_string(), "openai:gpt-5".to_string());
        role_models.insert("reviewer".to_string(), "anthropic:claude-opus-4".to_string());
        role_models.insert("grammar".to_string(), "gemini:2.5-pro".to_string());

        Self {
            providers: HashMap::new(),
            role_models,
        }
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProviderConnectionResult {
    pub ok: bool,
    pub role: String,
    pub provider: Option<String>,
    pub model: Option<String>,
    pub message: String,
}

pub fn app_data_root() -> Result<PathBuf, String> {
    if let Some(value) = std::env::var_os("WRITERIGHT_APP_DATA_DIR") {
        let root = PathBuf::from(value);
        fs::create_dir_all(&root).map_err(|err| format!("failed to create app data dir: {err}"))?;
        return Ok(root);
    }

    let fallback = std::env::temp_dir().join("writeright-app-data");
    fs::create_dir_all(&fallback).map_err(|err| format!("failed to create app data dir: {err}"))?;
    Ok(fallback)
}

fn settings_path(base: &Path) -> PathBuf {
    base.join(SETTINGS_FILE_NAME)
}

pub fn load_settings_from(base: &Path) -> Result<AppSettings, String> {
    let path = settings_path(base);
    if !path.exists() {
        return Ok(AppSettings::default());
    }

    let raw = fs::read_to_string(path).map_err(|err| format!("failed to read settings: {err}"))?;
    serde_json::from_str(&raw).map_err(|err| format!("failed to parse settings: {err}"))
}

pub fn save_settings_to(base: &Path, settings: &AppSettings) -> Result<(), String> {
    fs::create_dir_all(base).map_err(|err| format!("failed to create settings dir: {err}"))?;
    let payload =
        serde_json::to_string_pretty(settings).map_err(|err| format!("failed to serialize settings: {err}"))?;
    fs::write(settings_path(base), payload).map_err(|err| format!("failed to write settings: {err}"))
}

pub fn load_settings() -> Result<AppSettings, String> {
    let root = app_data_root()?;
    load_settings_from(&root)
}

pub fn save_settings(settings: &AppSettings) -> Result<(), String> {
    let root = app_data_root()?;
    save_settings_to(&root, settings)
}

pub fn set_provider_api_key(provider_id: &str, api_key: &str) -> Result<(), String> {
    if !providers::is_supported_provider(provider_id) {
        return Err(format!("unsupported provider: {provider_id}"));
    }

    let entry = Entry::new(SERVICE_NAME, provider_id).map_err(|err| format!("keychain init failed: {err}"))?;
    entry
        .set_password(api_key)
        .map_err(|err| format!("failed to store api key: {err}"))
}

pub fn get_provider_api_key(provider_id: &str) -> Result<Option<String>, String> {
    let entry = Entry::new(SERVICE_NAME, provider_id).map_err(|err| format!("keychain init failed: {err}"))?;
    match entry.get_password() {
        Ok(password) => Ok(Some(password)),
        Err(_) => Ok(None),
    }
}

fn resolve_provider_and_model(settings: &AppSettings, role: &str) -> Option<(String, String)> {
    let role_model = settings.role_models.get(role)?;
    let mut parts = role_model.splitn(2, ':');
    let provider = parts.next()?.trim();
    let model = parts.next()?.trim();
    if provider.is_empty() || model.is_empty() {
        return None;
    }
    Some((provider.to_string(), model.to_string()))
}

pub fn test_provider_connection(role: &str) -> Result<ProviderConnectionResult, String> {
    let settings = load_settings()?;
    let Some((provider, model)) = resolve_provider_and_model(&settings, role) else {
        return Ok(ProviderConnectionResult {
            ok: false,
            role: role.to_string(),
            provider: None,
            model: None,
            message: "role model is not configured".to_string(),
        });
    };

    if !providers::is_supported_provider(&provider) {
        return Ok(ProviderConnectionResult {
            ok: false,
            role: role.to_string(),
            provider: Some(provider),
            model: Some(model),
            message: "provider is not supported".to_string(),
        });
    }

    let key = get_provider_api_key(&provider)?;
    if key.as_deref().unwrap_or("").is_empty() {
        return Ok(ProviderConnectionResult {
            ok: false,
            role: role.to_string(),
            provider: Some(provider),
            model: Some(model),
            message: "api key is missing".to_string(),
        });
    }

    Ok(ProviderConnectionResult {
        ok: true,
        role: role.to_string(),
        provider: Some(provider),
        model: Some(model),
        message: "connection configuration looks valid".to_string(),
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn saves_and_loads_provider_config_by_role() {
        let root = tempdir().expect("temp dir");
        let mut settings = AppSettings::default();
        settings.providers.insert(
            "openai".to_string(),
            ProviderConfig {
                base_url: Some("https://api.openai.com/v1".to_string()),
                compatibility: Some("openai".to_string()),
            },
        );
        settings
            .role_models
            .insert("writer".to_string(), "openai:gpt-5".to_string());

        save_settings_to(root.path(), &settings).expect("save settings");
        let loaded = load_settings_from(root.path()).expect("load settings");

        assert_eq!(
            loaded
                .providers
                .get("openai")
                .and_then(|provider| provider.compatibility.clone())
                .unwrap_or_default(),
            "openai"
        );
        assert_eq!(
            loaded.role_models.get("writer").cloned().unwrap_or_default(),
            "openai:gpt-5"
        );
    }
}

