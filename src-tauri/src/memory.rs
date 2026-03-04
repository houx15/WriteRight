use crate::settings;
use chrono::Utc;
use rusqlite::{params, Connection};
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MemoryEvent {
    pub project_id: String,
    pub role: String,
    pub content: String,
    pub created_at: String,
}

fn memory_db_path() -> Result<PathBuf, String> {
    let root = settings::app_data_root()?;
    fs::create_dir_all(&root).map_err(|err| format!("failed to create app data dir: {err}"))?;
    Ok(root.join("writeright.db"))
}

fn open_connection(db_path: &Path) -> Result<Connection, String> {
    let connection = Connection::open(db_path).map_err(|err| format!("failed to open sqlite: {err}"))?;
    connection
        .execute_batch(
            "CREATE TABLE IF NOT EXISTS memory_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id TEXT NOT NULL,
                role TEXT NOT NULL,
                content TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_memory_events_lookup
            ON memory_events(project_id, role, created_at);",
        )
        .map_err(|err| format!("failed to initialize memory table: {err}"))?;
    Ok(connection)
}

pub fn append_memory_event_with_db(
    db_path: &Path,
    project_id: &str,
    role: &str,
    content: &str,
) -> Result<(), String> {
    let connection = open_connection(db_path)?;
    connection
        .execute(
            "INSERT INTO memory_events(project_id, role, content, created_at)
             VALUES(?1, ?2, ?3, ?4)",
            params![project_id, role, content, Utc::now().to_rfc3339()],
        )
        .map_err(|err| format!("failed to insert memory event: {err}"))?;
    Ok(())
}

pub fn list_memory_events_with_db(
    db_path: &Path,
    project_id: &str,
    role: &str,
    limit: i64,
) -> Result<Vec<MemoryEvent>, String> {
    let connection = open_connection(db_path)?;
    let mut statement = connection
        .prepare(
            "SELECT project_id, role, content, created_at
             FROM memory_events
             WHERE project_id = ?1 AND role = ?2
             ORDER BY created_at ASC
             LIMIT ?3",
        )
        .map_err(|err| format!("failed to prepare list query: {err}"))?;

    let rows = statement
        .query_map(params![project_id, role, limit], |row| {
            Ok(MemoryEvent {
                project_id: row.get(0)?,
                role: row.get(1)?,
                content: row.get(2)?,
                created_at: row.get(3)?,
            })
        })
        .map_err(|err| format!("failed to query memory events: {err}"))?;

    let mut events = Vec::new();
    for row in rows {
        events.push(row.map_err(|err| format!("failed to read memory row: {err}"))?);
    }
    Ok(events)
}

pub fn append_memory_event(project_id: &str, role: &str, content: &str) -> Result<(), String> {
    let db_path = memory_db_path()?;
    append_memory_event_with_db(&db_path, project_id, role, content)
}

pub fn list_memory_events(project_id: &str, role: &str) -> Result<Vec<MemoryEvent>, String> {
    let db_path = memory_db_path()?;
    list_memory_events_with_db(&db_path, project_id, role, 200)
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn memory_is_separated_by_project_and_role() {
        let dir = tempdir().expect("temp dir");
        let db_path = dir.path().join("memory.db");

        append_memory_event_with_db(&db_path, "book-a", "writer", "A").expect("insert A");
        append_memory_event_with_db(&db_path, "book-a", "reviewer", "B").expect("insert B");
        append_memory_event_with_db(&db_path, "book-b", "writer", "C").expect("insert C");

        let events = list_memory_events_with_db(&db_path, "book-a", "writer", 100).expect("list");
        assert_eq!(events.len(), 1);
        assert_eq!(events[0].content, "A");
    }
}

