use crate::metrics::{self, MetricRatio};

#[tauri::command]
pub fn record_metric(project_id: String, metric_key: String) -> Result<(), String> {
    metrics::record_metric(&project_id, &metric_key)
}

#[tauri::command]
pub fn get_acceptance_ratio(project_id: String) -> Result<MetricRatio, String> {
    metrics::acceptance_ratio(&project_id)
}

