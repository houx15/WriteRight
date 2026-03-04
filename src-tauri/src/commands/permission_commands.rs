use crate::permissions::{self, PermissionDecision};

#[tauri::command]
pub fn set_cross_file_permission(
    project_id: String,
    role: String,
    always_allow: bool,
) -> Result<(), String> {
    permissions::set_permission(&project_id, &role, "cross_file_read", always_allow)
}

#[tauri::command]
pub fn get_cross_file_permission(project_id: String, role: String) -> Result<PermissionDecision, String> {
    permissions::get_permission(&project_id, &role, "cross_file_read")
}

