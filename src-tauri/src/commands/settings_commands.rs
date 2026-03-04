use crate::settings::{self, AppSettings, ProviderConnectionResult};

#[tauri::command]
pub fn load_settings() -> Result<AppSettings, String> {
    settings::load_settings()
}

#[tauri::command]
pub fn save_settings(settings_payload: AppSettings) -> Result<(), String> {
    settings::save_settings(&settings_payload)
}

#[tauri::command]
pub fn set_provider_api_key(provider_id: String, api_key: String) -> Result<(), String> {
    settings::set_provider_api_key(&provider_id, &api_key)
}

#[tauri::command]
pub fn test_provider_connection(role: String) -> Result<ProviderConnectionResult, String> {
    settings::test_provider_connection(&role)
}

