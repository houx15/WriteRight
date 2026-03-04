use crate::snapshots::{self, Snapshot};

#[tauri::command]
pub fn create_snapshot(
    project_id: String,
    file_path: String,
    content: String,
    reason: String,
) -> Result<Snapshot, String> {
    snapshots::create_snapshot(&project_id, &file_path, &content, &reason)
}

#[tauri::command]
pub fn list_snapshots(project_id: String, file_path: String) -> Result<Vec<Snapshot>, String> {
    snapshots::list_snapshots(&project_id, &file_path)
}

#[tauri::command]
pub fn restore_snapshot(snapshot_id: String) -> Result<Snapshot, String> {
    snapshots::restore_snapshot(&snapshot_id)
}

