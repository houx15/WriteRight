use crate::settings;
use rusqlite::{params, Connection};
use serde::Serialize;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct PermissionDecision {
    pub project_id: String,
    pub role: String,
    pub permission_type: String,
    pub always_allow: bool,
}

fn permissions_db_path() -> Result<PathBuf, String> {
    let root = settings::app_data_root()?;
    Ok(root.join("writeright.db"))
}

fn open_connection(db_path: &Path) -> Result<Connection, String> {
    let connection = Connection::open(db_path).map_err(|err| format!("failed to open sqlite: {err}"))?;
    connection
        .execute_batch(
            "CREATE TABLE IF NOT EXISTS permissions (
                project_id TEXT NOT NULL,
                role TEXT NOT NULL,
                permission_type TEXT NOT NULL,
                always_allow INTEGER NOT NULL DEFAULT 0,
                PRIMARY KEY(project_id, role, permission_type)
            );",
        )
        .map_err(|err| format!("failed to initialize permissions table: {err}"))?;
    Ok(connection)
}

pub fn set_permission_with_db(
    db_path: &Path,
    project_id: &str,
    role: &str,
    permission_type: &str,
    always_allow: bool,
) -> Result<(), String> {
    let connection = open_connection(db_path)?;
    connection
        .execute(
            "INSERT INTO permissions(project_id, role, permission_type, always_allow)
             VALUES(?1, ?2, ?3, ?4)
             ON CONFLICT(project_id, role, permission_type)
             DO UPDATE SET always_allow = excluded.always_allow",
            params![project_id, role, permission_type, if always_allow { 1 } else { 0 }],
        )
        .map_err(|err| format!("failed to upsert permission: {err}"))?;
    Ok(())
}

pub fn get_permission_with_db(
    db_path: &Path,
    project_id: &str,
    role: &str,
    permission_type: &str,
) -> Result<PermissionDecision, String> {
    let connection = open_connection(db_path)?;
    let mut statement = connection
        .prepare(
            "SELECT always_allow
             FROM permissions
             WHERE project_id = ?1 AND role = ?2 AND permission_type = ?3",
        )
        .map_err(|err| format!("failed to prepare permission query: {err}"))?;

    let mut rows = statement
        .query(params![project_id, role, permission_type])
        .map_err(|err| format!("failed to query permission: {err}"))?;
    let always_allow = match rows.next().map_err(|err| format!("failed to read permission row: {err}"))? {
        Some(row) => row
            .get::<_, i64>(0)
            .map_err(|err| format!("failed to parse permission value: {err}"))?
            == 1,
        None => false,
    };

    Ok(PermissionDecision {
        project_id: project_id.to_string(),
        role: role.to_string(),
        permission_type: permission_type.to_string(),
        always_allow,
    })
}

pub fn set_permission(
    project_id: &str,
    role: &str,
    permission_type: &str,
    always_allow: bool,
) -> Result<(), String> {
    let db_path = permissions_db_path()?;
    set_permission_with_db(&db_path, project_id, role, permission_type, always_allow)
}

pub fn get_permission(project_id: &str, role: &str, permission_type: &str) -> Result<PermissionDecision, String> {
    let db_path = permissions_db_path()?;
    get_permission_with_db(&db_path, project_id, role, permission_type)
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn stores_allow_once_and_always_allow_decisions() {
        let dir = tempdir().expect("temp dir");
        let db_path = dir.path().join("permissions.db");

        let initial =
            get_permission_with_db(&db_path, "book-a", "writer", "cross_file_read").expect("get initial");
        assert!(!initial.always_allow);

        set_permission_with_db(&db_path, "book-a", "writer", "cross_file_read", true).expect("set allow");
        let updated =
            get_permission_with_db(&db_path, "book-a", "writer", "cross_file_read").expect("get updated");
        assert!(updated.always_allow);
    }
}

