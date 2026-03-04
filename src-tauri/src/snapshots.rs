use crate::settings;
use chrono::Utc;
use rusqlite::{params, Connection};
use serde::Serialize;
use std::path::{Path, PathBuf};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    pub id: String,
    pub project_id: String,
    pub file_path: String,
    pub content: String,
    pub reason: String,
    pub created_at: String,
}

fn snapshots_db_path() -> Result<PathBuf, String> {
    let root = settings::app_data_root()?;
    Ok(root.join("writeright.db"))
}

fn open_connection(db_path: &Path) -> Result<Connection, String> {
    let connection = Connection::open(db_path).map_err(|err| format!("failed to open sqlite: {err}"))?;
    connection
        .execute_batch(
            "CREATE TABLE IF NOT EXISTS snapshots (
                id TEXT PRIMARY KEY,
                project_id TEXT NOT NULL,
                file_path TEXT NOT NULL,
                content TEXT NOT NULL,
                reason TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_snapshots_lookup
            ON snapshots(project_id, file_path, created_at DESC);",
        )
        .map_err(|err| format!("failed to initialize snapshots table: {err}"))?;
    Ok(connection)
}

pub fn create_snapshot_with_db(
    db_path: &Path,
    project_id: &str,
    file_path: &str,
    content: &str,
    reason: &str,
) -> Result<Snapshot, String> {
    let connection = open_connection(db_path)?;
    let snapshot = Snapshot {
        id: Uuid::new_v4().to_string(),
        project_id: project_id.to_string(),
        file_path: file_path.to_string(),
        content: content.to_string(),
        reason: reason.to_string(),
        created_at: Utc::now().to_rfc3339(),
    };

    connection
        .execute(
            "INSERT INTO snapshots(id, project_id, file_path, content, reason, created_at)
             VALUES(?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                snapshot.id,
                snapshot.project_id,
                snapshot.file_path,
                snapshot.content,
                snapshot.reason,
                snapshot.created_at
            ],
        )
        .map_err(|err| format!("failed to insert snapshot: {err}"))?;

    Ok(snapshot)
}

pub fn list_snapshots_with_db(db_path: &Path, project_id: &str, file_path: &str) -> Result<Vec<Snapshot>, String> {
    let connection = open_connection(db_path)?;
    let mut statement = connection
        .prepare(
            "SELECT id, project_id, file_path, content, reason, created_at
             FROM snapshots
             WHERE project_id = ?1 AND file_path = ?2
             ORDER BY created_at DESC
             LIMIT 100",
        )
        .map_err(|err| format!("failed to prepare snapshot query: {err}"))?;

    let rows = statement
        .query_map(params![project_id, file_path], |row| {
            Ok(Snapshot {
                id: row.get(0)?,
                project_id: row.get(1)?,
                file_path: row.get(2)?,
                content: row.get(3)?,
                reason: row.get(4)?,
                created_at: row.get(5)?,
            })
        })
        .map_err(|err| format!("failed to list snapshots: {err}"))?;

    let mut snapshots = Vec::new();
    for row in rows {
        snapshots.push(row.map_err(|err| format!("failed to parse snapshot row: {err}"))?);
    }
    Ok(snapshots)
}

pub fn restore_snapshot_with_db(db_path: &Path, snapshot_id: &str) -> Result<Snapshot, String> {
    let connection = open_connection(db_path)?;
    let mut statement = connection
        .prepare(
            "SELECT id, project_id, file_path, content, reason, created_at
             FROM snapshots WHERE id = ?1 LIMIT 1",
        )
        .map_err(|err| format!("failed to prepare restore query: {err}"))?;

    statement
        .query_row(params![snapshot_id], |row| {
            Ok(Snapshot {
                id: row.get(0)?,
                project_id: row.get(1)?,
                file_path: row.get(2)?,
                content: row.get(3)?,
                reason: row.get(4)?,
                created_at: row.get(5)?,
            })
        })
        .map_err(|err| format!("failed to restore snapshot: {err}"))
}

pub fn create_snapshot(
    project_id: &str,
    file_path: &str,
    content: &str,
    reason: &str,
) -> Result<Snapshot, String> {
    let db_path = snapshots_db_path()?;
    create_snapshot_with_db(&db_path, project_id, file_path, content, reason)
}

pub fn list_snapshots(project_id: &str, file_path: &str) -> Result<Vec<Snapshot>, String> {
    let db_path = snapshots_db_path()?;
    list_snapshots_with_db(&db_path, project_id, file_path)
}

pub fn restore_snapshot(snapshot_id: &str) -> Result<Snapshot, String> {
    let db_path = snapshots_db_path()?;
    restore_snapshot_with_db(&db_path, snapshot_id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn create_list_and_restore_snapshots() {
        let dir = tempdir().expect("temp dir");
        let db = dir.path().join("snapshots.db");

        let created =
            create_snapshot_with_db(&db, "book-a", "draft.md", "First draft", "manual-save").expect("create");
        let list = list_snapshots_with_db(&db, "book-a", "draft.md").expect("list");
        assert_eq!(list.len(), 1);
        assert_eq!(list[0].id, created.id);

        let restored = restore_snapshot_with_db(&db, &created.id).expect("restore");
        assert_eq!(restored.content, "First draft");
    }
}

