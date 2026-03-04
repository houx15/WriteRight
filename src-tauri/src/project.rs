use crate::safety;
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};
use walkdir::WalkDir;

const STYLE_FILE: &str = ".writeright/style.md";
const INITIAL_DRAFT_FILE: &str = "draft.md";

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ProjectFile {
    pub path: String,
}

#[derive(Debug, Serialize, Clone)]
#[serde(rename_all = "camelCase")]
pub struct ProjectHandle {
    pub name: String,
    pub root_path: String,
    pub files: Vec<ProjectFile>,
}

fn normalize_project_name(name: &str) -> String {
    let trimmed = name.trim();
    if trimmed.is_empty() {
        "Untitled Project".to_string()
    } else {
        trimmed.to_string()
    }
}

pub fn resolve_safe_path(project_root: &Path, relative_path: &str) -> Result<PathBuf, String> {
    safety::ensure_path_within_project_root(project_root, relative_path)
}

fn collect_markdown_files(project_root: &Path) -> Result<Vec<ProjectFile>, String> {
    let root = fs::canonicalize(project_root)
        .map_err(|err| format!("failed to resolve project root: {err}"))?;
    let mut files = Vec::new();

    for entry in WalkDir::new(&root).into_iter().filter_map(Result::ok) {
        let path = entry.path();
        if entry.file_type().is_dir() && path.ends_with(".writeright") {
            continue;
        }
        if !entry.file_type().is_file() {
            continue;
        }

        let Some(extension) = path.extension() else {
            continue;
        };
        if extension.to_string_lossy().to_ascii_lowercase() != "md" {
            continue;
        }

        let relative_path = path
            .strip_prefix(&root)
            .map_err(|err| format!("failed to strip root prefix: {err}"))?
            .to_string_lossy()
            .to_string();

        files.push(ProjectFile {
            path: relative_path.replace('\\', "/"),
        });
    }

    files.sort_by(|left, right| left.path.cmp(&right.path));
    Ok(files)
}

pub fn create_project_scaffold(location: &Path, name: &str) -> Result<ProjectHandle, String> {
    let project_name = normalize_project_name(name);
    let project_root = location.join(&project_name);
    fs::create_dir_all(project_root.join(".writeright"))
        .map_err(|err| format!("failed to create .writeright folder: {err}"))?;

    fs::write(
        project_root.join(STYLE_FILE),
        "# Style Guide\n\nDescribe your preferred writing style here.\n",
    )
    .map_err(|err| format!("failed to write style file: {err}"))?;
    fs::write(
        project_root.join(INITIAL_DRAFT_FILE),
        "# Draft\n\nStart writing your first draft here.\n",
    )
    .map_err(|err| format!("failed to write initial draft: {err}"))?;

    open_project(&project_root)
}

pub fn open_project(project_root: &Path) -> Result<ProjectHandle, String> {
    let absolute_root = fs::canonicalize(project_root)
        .map_err(|err| format!("failed to open project: {err}"))?;
    let files = collect_markdown_files(&absolute_root)?;
    let name = absolute_root
        .file_name()
        .map(|value| value.to_string_lossy().to_string())
        .unwrap_or_else(|| "Untitled Project".to_string());

    Ok(ProjectHandle {
        name,
        root_path: absolute_root.to_string_lossy().to_string(),
        files,
    })
}

pub fn list_project_files(project_root: &Path) -> Result<Vec<ProjectFile>, String> {
    collect_markdown_files(project_root)
}

pub fn read_project_file(project_root: &Path, relative_path: &str) -> Result<String, String> {
    let path = resolve_safe_path(project_root, relative_path)?;
    fs::read_to_string(path).map_err(|err| format!("failed to read file: {err}"))
}

pub fn write_project_file(
    project_root: &Path,
    relative_path: &str,
    content: &str,
) -> Result<(), String> {
    write_project_file_guarded(project_root, relative_path, content, false, true)
}

pub fn write_project_file_guarded(
    project_root: &Path,
    relative_path: &str,
    content: &str,
    is_ai_write: bool,
    has_review_approval: bool,
) -> Result<(), String> {
    let path = resolve_safe_path(project_root, relative_path)?;
    if is_ai_write {
        safety::ensure_ai_command_allowlisted("write_project_file")?;
        let previous = fs::read_to_string(&path).unwrap_or_default();
        safety::ensure_destructive_write_allowed(&previous, content, has_review_approval)?;
    }
    fs::write(path, content).map_err(|err| format!("failed to write file: {err}"))
}

#[cfg(test)]
mod tests {
    use super::*;
    use tempfile::tempdir;

    #[test]
    fn creates_project_with_expected_files() {
        let root = tempdir().expect("temp dir");
        create_project_scaffold(root.path(), "My Book").expect("create project");

        assert!(root.path().join("My Book/.writeright/style.md").exists());
        assert!(root.path().join("My Book/draft.md").exists());
    }

    #[test]
    fn blocks_path_traversal_outside_root() {
        let root = tempdir().expect("temp dir");
        let project = root.path().join("Project");
        fs::create_dir_all(&project).expect("create project");
        fs::write(project.join("draft.md"), "draft").expect("seed file");

        let error = read_project_file(&project, "../outside.md").expect_err("should fail");
        assert!(error.contains("inside project root"));
    }
}
