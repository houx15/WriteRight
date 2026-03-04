use crate::settings;
use chrono::Utc;
use rusqlite::{params, Connection};
use serde::Serialize;
use std::path::{Path, PathBuf};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct MetricRatio {
    pub project_id: String,
    pub accepted: i64,
    pub rejected: i64,
    pub acceptance_ratio: f64,
}

fn metrics_db_path() -> Result<PathBuf, String> {
    let root = settings::app_data_root()?;
    Ok(root.join("writeright.db"))
}

fn open_connection(db_path: &Path) -> Result<Connection, String> {
    let connection = Connection::open(db_path).map_err(|err| format!("failed to open sqlite: {err}"))?;
    connection
        .execute_batch(
            "CREATE TABLE IF NOT EXISTS metric_events (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                project_id TEXT NOT NULL,
                metric_key TEXT NOT NULL,
                created_at TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS idx_metric_events_lookup
            ON metric_events(project_id, metric_key, created_at);",
        )
        .map_err(|err| format!("failed to initialize metric table: {err}"))?;
    Ok(connection)
}

pub fn record_metric_with_db(db_path: &Path, project_id: &str, metric_key: &str) -> Result<(), String> {
    let connection = open_connection(db_path)?;
    connection
        .execute(
            "INSERT INTO metric_events(project_id, metric_key, created_at)
             VALUES(?1, ?2, ?3)",
            params![project_id, metric_key, Utc::now().to_rfc3339()],
        )
        .map_err(|err| format!("failed to record metric: {err}"))?;
    Ok(())
}

fn metric_count(connection: &Connection, project_id: &str, metric_key: &str) -> Result<i64, String> {
    connection
        .query_row(
            "SELECT COUNT(*) FROM metric_events WHERE project_id = ?1 AND metric_key = ?2",
            params![project_id, metric_key],
            |row| row.get::<_, i64>(0),
        )
        .map_err(|err| format!("failed to count metric: {err}"))
}

pub fn acceptance_ratio_with_db(db_path: &Path, project_id: &str) -> Result<MetricRatio, String> {
    let connection = open_connection(db_path)?;
    let accepted = metric_count(&connection, project_id, "suggestion_accepted")?;
    let rejected = metric_count(&connection, project_id, "suggestion_rejected")?;
    let total = accepted + rejected;
    let ratio = if total > 0 {
        accepted as f64 / total as f64
    } else {
        0.0
    };

    Ok(MetricRatio {
        project_id: project_id.to_string(),
        accepted,
        rejected,
        acceptance_ratio: ratio,
    })
}

pub fn record_metric(project_id: &str, metric_key: &str) -> Result<(), String> {
    let db_path = metrics_db_path()?;
    record_metric_with_db(&db_path, project_id, metric_key)
}

pub fn acceptance_ratio(project_id: &str) -> Result<MetricRatio, String> {
    let db_path = metrics_db_path()?;
    acceptance_ratio_with_db(&db_path, project_id)
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn computes_acceptance_ratio_from_metric_events() {
        let dir = tempdir().expect("temp dir");
        let db = dir.path().join("metrics.db");

        record_metric_with_db(&db, "book-a", "suggestion_accepted").expect("accepted 1");
        record_metric_with_db(&db, "book-a", "suggestion_rejected").expect("rejected 1");
        record_metric_with_db(&db, "book-a", "suggestion_rejected").expect("rejected 2");

        let ratio = acceptance_ratio_with_db(&db, "book-a").expect("ratio");
        assert_eq!(ratio.accepted, 1);
        assert_eq!(ratio.rejected, 2);
        assert!((ratio.acceptance_ratio - (1.0 / 3.0)).abs() < 1e-9);
    }
}

