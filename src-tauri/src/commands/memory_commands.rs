use crate::memory::{self, MemoryEvent};

#[tauri::command]
pub fn append_memory_event(project_id: String, role: String, content: String) -> Result<(), String> {
    memory::append_memory_event(&project_id, &role, &content)
}

#[tauri::command]
pub fn list_memory_events(project_id: String, role: String) -> Result<Vec<MemoryEvent>, String> {
    memory::list_memory_events(&project_id, &role)
}

