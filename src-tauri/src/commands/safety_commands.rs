use crate::safety;

#[tauri::command]
pub fn validate_ai_command(command: String) -> Result<(), String> {
    safety::ensure_ai_command_allowlisted(&command)
}

