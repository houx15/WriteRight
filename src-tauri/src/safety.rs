use std::collections::HashSet;
use std::fs;
use std::path::{Path, PathBuf};

pub fn ai_command_allowlist() -> HashSet<&'static str> {
    HashSet::from([
        "list_project_files",
        "read_project_file",
        "write_project_file",
        "append_memory_event",
        "list_memory_events",
    ])
}

pub fn ensure_ai_command_allowlisted(command: &str) -> Result<(), String> {
    if ai_command_allowlist().contains(command) {
        Ok(())
    } else {
        Err(format!("command is outside AI allowlist: {command}"))
    }
}

pub fn ensure_path_within_project_root(project_root: &Path, relative_path: &str) -> Result<PathBuf, String> {
    let root = fs::canonicalize(project_root).map_err(|err| format!("failed to resolve root path: {err}"))?;
    let candidate = root.join(relative_path);
    let normalized = candidate
        .canonicalize()
        .unwrap_or_else(|_| candidate.clone());
    if normalized.starts_with(&root) {
        Ok(candidate)
    } else {
        Err("path must stay inside project root".to_string())
    }
}

pub fn ensure_destructive_write_allowed(
    previous_content: &str,
    next_content: &str,
    has_review_approval: bool,
) -> Result<(), String> {
    let destructive = next_content.len() < previous_content.len();
    if destructive && !has_review_approval {
        return Err("destructive write requires explicit review approval".to_string());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn disallow_path_traversal_outside_root() {
        let dir = tempdir().expect("temp dir");
        fs::write(dir.path().join("draft.md"), "content").expect("seed");
        let error = ensure_path_within_project_root(dir.path(), "../outside.md").expect_err("should fail");
        assert!(error.contains("inside project root"));
    }

    #[test]
    fn disallow_non_allowlisted_commands() {
        let error = ensure_ai_command_allowlisted("run_shell").expect_err("should fail");
        assert!(error.contains("allowlist"));
    }

    #[test]
    fn destructive_write_requires_review() {
        let error =
            ensure_destructive_write_allowed("A\n\nB", "A", false).expect_err("missing review should fail");
        assert!(error.contains("review approval"));
    }
}

