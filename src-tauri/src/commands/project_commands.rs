use crate::project;
use crate::project::{ProjectFile, ProjectHandle};
use std::path::PathBuf;

#[tauri::command]
pub fn create_project(name: String, location: String) -> Result<ProjectHandle, String> {
    let location_path = PathBuf::from(location);
    project::create_project_scaffold(&location_path, &name)
}

#[tauri::command]
pub fn open_project(path: String) -> Result<ProjectHandle, String> {
    let project_path = PathBuf::from(path);
    project::open_project(&project_path)
}

#[tauri::command]
pub fn list_project_files(path: String) -> Result<Vec<ProjectFile>, String> {
    let project_path = PathBuf::from(path);
    project::list_project_files(&project_path)
}

#[tauri::command]
pub fn read_project_file(path: String, relative_path: String) -> Result<String, String> {
    let project_path = PathBuf::from(path);
    project::read_project_file(&project_path, &relative_path)
}

#[tauri::command]
pub fn write_project_file(
    path: String,
    relative_path: String,
    content: String,
    is_ai_write: Option<bool>,
    has_review_approval: Option<bool>,
) -> Result<(), String> {
    let project_path = PathBuf::from(path);
    project::write_project_file_guarded(
        &project_path,
        &relative_path,
        &content,
        is_ai_write.unwrap_or(false),
        has_review_approval.unwrap_or(false),
    )
}
