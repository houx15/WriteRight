mod memory;
mod metrics;
mod permissions;
mod commands;
mod project;
mod providers;
mod safety;
mod snapshots;
mod settings;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .invoke_handler(tauri::generate_handler![
            commands::project_commands::create_project,
            commands::project_commands::open_project,
            commands::project_commands::list_project_files,
            commands::project_commands::read_project_file,
            commands::project_commands::write_project_file,
            commands::settings_commands::load_settings,
            commands::settings_commands::save_settings,
            commands::settings_commands::set_provider_api_key,
            commands::settings_commands::test_provider_connection,
            commands::memory_commands::append_memory_event,
            commands::memory_commands::list_memory_events,
            commands::permission_commands::set_cross_file_permission,
            commands::permission_commands::get_cross_file_permission,
            commands::safety_commands::validate_ai_command,
            commands::snapshot_commands::create_snapshot,
            commands::snapshot_commands::list_snapshots,
            commands::snapshot_commands::restore_snapshot,
            commands::metrics_commands::record_metric,
            commands::metrics_commands::get_acceptance_ratio,
        ])
        .run(tauri::generate_context!())
        .expect("error while running WriteRight");
}
