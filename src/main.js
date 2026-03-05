import { isTauriRuntime } from "./bridge/tauri-project.js";
import {
  getCrossFilePermission,
  setCrossFilePermission,
} from "./bridge/tauri-permissions.js";
import {
  appendMemoryEvent as appendMemoryEventRemote,
  listMemoryEvents as listMemoryEventsRemote,
} from "./bridge/tauri-memory.js";
import {
  getAcceptanceRatio as getRemoteAcceptanceRatio,
  recordMetric as recordRemoteMetric,
} from "./bridge/tauri-metrics.js";
import {
  createSnapshot as createRemoteSnapshot,
  listSnapshots as listRemoteSnapshots,
  restoreSnapshot as restoreRemoteSnapshot,
} from "./bridge/tauri-snapshots.js";
import {
  loadSettings as loadSettingsFromTauri,
  saveSettings as saveSettingsToTauri,
  setProviderApiKey as setProviderApiKeyInTauri,
  testProviderConnection,
} from "./bridge/tauri-settings.js";
import {
  appendMemoryEvent as appendMemoryEventLocal,
  createMemoryStore,
  listReadableMemory,
} from "./core/context-builder.js";
import {
  createMetricsState,
  getAcceptanceRatio as getLocalAcceptanceRatio,
  incrementMetric,
  isAiActionAllowed,
} from "./core/metrics.js";
import { formatStyleSummary } from "./core/style-rules.js";
import {
  applyReviewDecision,
  applyReviewedChanges,
  createEditorState,
  createRewriteRequest,
  setEditorText,
  switchFile,
} from "./ui/editor-state.js";
import {
  createLayoutState,
  toggleLeftPane,
  toggleMarkdownView,
  toggleRightPane,
  toggleToolbar,
} from "./ui/layout-state.js";
import {
  createPermissionState,
  getPermissionDecision,
  recordPermissionPromptShown,
  setAlwaysAllow,
} from "./ui/permission-state.js";
import {
  createSettingsState,
  setConnectionStatus,
  setProviderConfig,
  setRoleModel,
} from "./ui/settings-state.js";
import {
  createThemeState,
  setCustomBackground,
  setSystemPreference,
  setThemeMode,
  toThemeCssVars,
} from "./ui/theme-state.js";
import {
  createTypographyState,
  setFontSize,
  setLineHeight,
  setParagraphSpacing,
  toTypographyCssVars,
} from "./ui/typography-state.js";

const SAMPLE_PROJECT = {
  name: "sample-project",
  styleRules: {
    voice: "clear, concrete, and human",
    audience: "curious professionals",
    rules: [
      "Prefer short paragraphs",
      "Avoid hype and empty adjectives",
      "Use concrete examples over abstractions",
    ],
  },
  files: [
    {
      path: "chapter-01.md",
      content:
        "# Chapter 1\n\nThe city smelled like rain and old libraries.\n\nI promised myself I would finish this draft before dawn.",
    },
    {
      path: "chapter-02.md",
      content:
        "# Chapter 2\n\nMornings are where arguments become architecture.\n\nIf the premise survives daylight, it deserves another page.",
    },
  ],
};

function createBlankProject(name) {
  return {
    name: name || "My Writing Project",
    styleRules: {
      voice: "clear and concrete",
      audience: "general readers",
      rules: ["Keep paragraphs focused on one idea."],
    },
    files: [
      {
        path: "draft-01.md",
        content: "# Draft 1\n\nStart writing here.",
      },
    ],
  };
}

const elements = {
  onboardingView: document.getElementById("onboardingView"),
  shell: document.getElementById("shell"),
  startSampleButton: document.getElementById("startSampleButton"),
  startBlankButton: document.getElementById("startBlankButton"),
  newProjectNameInput: document.getElementById("newProjectNameInput"),

  projectBadge: document.getElementById("projectBadge"),
  leftPane: document.getElementById("leftPane"),
  leftResizeHandle: document.getElementById("leftResizeHandle"),
  rightPane: document.getElementById("rightPane"),
  rightResizeHandle: document.getElementById("rightResizeHandle"),
  leftPaneToggle: document.getElementById("leftPaneToggle"),
  rightPaneToggle: document.getElementById("rightPaneToggle"),
  toolbarToggle: document.getElementById("toolbarToggle"),
  markdownToggle: document.getElementById("markdownToggle"),
  openSettingsButton: document.getElementById("openSettingsButton"),

  fileList: document.getElementById("fileList"),
  newFileButton: document.getElementById("newFileButton"),
  documentTitleInput: document.getElementById("documentTitleInput"),
  currentFileLabel: document.getElementById("currentFileLabel"),

  editorToolbar: document.getElementById("editorToolbar"),
  editorSurface: document.getElementById("editorSurface"),
  editorInput: document.getElementById("editorInput"),
  markdownPreview: document.getElementById("markdownPreview"),

  rewriteInstruction: document.getElementById("rewriteInstruction"),
  rewriteButton: document.getElementById("rewriteButton"),
  reviewList: document.getElementById("reviewList"),
  applyChangesButton: document.getElementById("applyChangesButton"),
  chatLog: document.getElementById("chatLog"),
  styleSummary: document.getElementById("styleSummary"),

  saveSnapshotButton: document.getElementById("saveSnapshotButton"),
  snapshotSelect: document.getElementById("snapshotSelect"),
  restoreSnapshotButton: document.getElementById("restoreSnapshotButton"),

  settingsPanel: document.getElementById("settingsPanel"),
  closeSettingsButton: document.getElementById("closeSettingsButton"),
  prefsTabAppearance: document.getElementById("prefsTabAppearance"),
  prefsTabAi: document.getElementById("prefsTabAi"),
  prefsTabGeneral: document.getElementById("prefsTabGeneral"),
  prefsPanelAppearance: document.getElementById("prefsPanelAppearance"),
  prefsPanelAi: document.getElementById("prefsPanelAi"),
  prefsPanelGeneral: document.getElementById("prefsPanelGeneral"),
  writerModelInput: document.getElementById("writerModelInput"),
  reviewerModelInput: document.getElementById("reviewerModelInput"),
  grammarModelInput: document.getElementById("grammarModelInput"),
  providerIdInput: document.getElementById("providerIdInput"),
  providerBaseUrlInput: document.getElementById("providerBaseUrlInput"),
  providerCompatibilityInput: document.getElementById("providerCompatibilityInput"),
  providerApiKeyInput: document.getElementById("providerApiKeyInput"),
  saveSettingsButton: document.getElementById("saveSettingsButton"),
  saveApiKeyButton: document.getElementById("saveApiKeyButton"),
  testConnectionButton: document.getElementById("testConnectionButton"),

  themeModeSelect: document.getElementById("themeModeSelect"),
  customBackgroundInput: document.getElementById("customBackgroundInput"),
  fontSizeInput: document.getElementById("fontSizeInput"),
  lineHeightInput: document.getElementById("lineHeightInput"),
  paragraphSpacingInput: document.getElementById("paragraphSpacingInput"),
  memoryList: document.getElementById("memoryList"),

  permissionPrompt: document.getElementById("permissionPrompt"),
  permissionPromptText: document.getElementById("permissionPromptText"),
  permissionAlwaysAllowInput: document.getElementById("permissionAlwaysAllowInput"),
  permissionAllowButton: document.getElementById("permissionAllowButton"),
  permissionDenyButton: document.getElementById("permissionDenyButton"),

  roleTabs: Array.from(document.querySelectorAll(".role-tab")),
  statusBar: document.getElementById("statusBar"),
};

let state = createEditorState(SAMPLE_PROJECT);
let layoutState = createLayoutState();
let themeState = createThemeState(loadStored("theme", {}));
let typographyState = createTypographyState(loadStored("typography", {}));
let settingsState = createSettingsState(loadStored("settings", {}));
let permissionState = createPermissionState();
let metricsState = createMetricsState();
const memoryStore = createMemoryStore();
let pendingPermissionResolve = null;
let localSnapshots = [];
let activeRole = "writer";
let activePreferencesTab = "appearance";
let onboardingDone = loadStored("onboardingDone", false);
const PANE_LIMITS = {
  leftMin: 190,
  leftMax: 460,
  rightMin: 260,
  rightMax: 520,
  collapsedWidth: 52,
  hideThreshold: 130,
};
const storedPaneWidths = loadStored("paneWidths", {});
let paneWidths = {
  left: Number.isFinite(storedPaneWidths.left) ? storedPaneWidths.left : 250,
  right: Number.isFinite(storedPaneWidths.right) ? storedPaneWidths.right : 330,
};
paneWidths = {
  left: clamp(paneWidths.left, PANE_LIMITS.leftMin, PANE_LIMITS.leftMax),
  right: clamp(paneWidths.right, PANE_LIMITS.rightMin, PANE_LIMITS.rightMax),
};
let resizeSession = null;

function loadStored(key, fallback) {
  try {
    const value = localStorage.getItem(`writeright.${key}`);
    return value ? JSON.parse(value) : fallback;
  } catch (_error) {
    return fallback;
  }
}

function persistStored(key, value) {
  try {
    localStorage.setItem(`writeright.${key}`, JSON.stringify(value));
  } catch (_error) {
    // ignore
  }
}

function setStatus(message) {
  elements.statusBar.textContent = message;
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function persistPaneWidths() {
  persistStored("paneWidths", paneWidths);
}

function setToggleButtonMetadata(button, label) {
  button.title = label;
  button.setAttribute("aria-label", label);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function textToHtml(text) {
  const normalized = String(text || "").replace(/\r\n/g, "\n");
  const blocks = normalized.split(/\n{2,}/);
  return blocks
    .map((block) => `<p>${escapeHtml(block || "").replaceAll("\n", "<br>")}</p>`)
    .join("");
}

function htmlToText() {
  const text = elements.editorSurface.innerText.replace(/\r\n/g, "\n");
  return text.replace(/\n{3,}/g, "\n\n").trimEnd();
}

function renderEditorSurfaceFromState() {
  elements.editorSurface.innerHTML = textToHtml(state.editorText || "");
  elements.editorInput.value = state.editorText || "";
  if (layoutState.markdownViewEnabled) {
    elements.markdownPreview.textContent = state.editorText || "";
  }
}

function syncStateFromEditorSurface() {
  const text = htmlToText();
  state = setEditorText(state, text);
  elements.editorInput.value = state.editorText;
  if (layoutState.markdownViewEnabled) {
    elements.markdownPreview.textContent = state.editorText;
  }
}

function getEditorSelectionOffsets() {
  const selection = window.getSelection();
  if (!selection || selection.rangeCount === 0) {
    return null;
  }
  const range = selection.getRangeAt(0);
  if (!elements.editorSurface.contains(range.commonAncestorContainer)) {
    return null;
  }

  const preRange = range.cloneRange();
  preRange.selectNodeContents(elements.editorSurface);
  preRange.setEnd(range.startContainer, range.startOffset);
  const start = preRange.toString().length;
  const selectedText = range.toString();
  const end = start + selectedText.length;

  return { start, end, selectedText };
}

function nextFileName(files) {
  const pattern = /^draft-(\d+)\.md$/;
  let max = 0;
  for (const file of files) {
    const match = file.path.match(pattern);
    if (match) {
      max = Math.max(max, Number(match[1]));
    }
  }
  return `draft-${String(max + 1).padStart(2, "0")}.md`;
}

function addFile(currentState, path, content) {
  return {
    ...currentState,
    files: [...currentState.files, { path, content }],
    currentFilePath: path,
    editorText: content,
    activeReview: null,
    lastError: null,
  };
}

function renameCurrentFile(currentState, nextPath) {
  const sanitized = nextPath.trim();
  if (!sanitized) {
    return { ...currentState, lastError: "File name cannot be empty." };
  }
  const withExtension = sanitized.endsWith(".md") ? sanitized : `${sanitized}.md`;
  const duplicate = currentState.files.find((file) => file.path === withExtension);
  if (duplicate && duplicate.path !== currentState.currentFilePath) {
    return { ...currentState, lastError: "A file with this name already exists." };
  }

  return {
    ...currentState,
    files: currentState.files.map((file) =>
      file.path === currentState.currentFilePath ? { ...file, path: withExtension } : file,
    ),
    currentFilePath: withExtension,
    lastError: null,
  };
}

function renderFileList() {
  elements.fileList.innerHTML = "";
  for (const file of state.files) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "file-item";
    if (file.path === state.currentFilePath) {
      button.classList.add("active");
    }
    button.textContent = file.path;
    button.addEventListener("click", async () => {
      state = switchFile(state, file.path);
      renderEditorSurfaceFromState();
      await loadSnapshotsForCurrentFile();
      renderWorkspace();
      setStatus(`Opened ${file.path}`);
    });
    elements.fileList.appendChild(button);
  }
}

function renderChatLog() {
  if (state.chatMessages.length === 0) {
    elements.chatLog.innerHTML =
      '<p class="chat-message"><strong>Assistant:</strong> Select text, choose a role, and ask for a rewrite.</p>';
    return;
  }

  elements.chatLog.innerHTML = state.chatMessages
    .map(
      (message) =>
        `<p class="chat-message"><strong>${message.role === "user" ? "You" : "Assistant"}:</strong> ${message.content}</p>`,
    )
    .join("");
}

function renderReviewList() {
  if (!state.activeReview) {
    elements.reviewList.innerHTML =
      '<p class="chat-message"><strong>Assistant:</strong> No pending paragraph review.</p>';
    elements.applyChangesButton.disabled = true;
    return;
  }

  const reviewChanges = state.activeReview.changes.filter((change) => change.type !== "unchanged");
  if (reviewChanges.length === 0) {
    elements.reviewList.innerHTML =
      '<p class="chat-message"><strong>Assistant:</strong> No paragraph-level changes detected.</p>';
    elements.applyChangesButton.disabled = true;
    return;
  }

  elements.applyChangesButton.disabled = false;
  elements.reviewList.innerHTML = "";
  for (const change of reviewChanges) {
    const container = document.createElement("article");
    container.className = "review-item";
    container.innerHTML = `
      <strong>${change.type.toUpperCase()}</strong>
      <pre>Before:\n${change.original ?? "(none)"}</pre>
      <pre>After:\n${change.proposed ?? "(none)"}</pre>
      <p class="chat-message"><strong>Decision:</strong> ${change.decision}</p>
      <div class="review-actions">
        <button type="button" data-change-id="${change.id}" data-decision="accept">Accept</button>
        <button type="button" class="secondary" data-change-id="${change.id}" data-decision="reject">Reject</button>
      </div>
    `;

    for (const button of container.querySelectorAll("button")) {
      button.addEventListener("click", () => {
        const decision = button.getAttribute("data-decision");
        const changeId = button.getAttribute("data-change-id");
        state = applyReviewDecision(state, changeId, decision);
        renderReviewList();
      });
    }

    elements.reviewList.appendChild(container);
  }
}

function renderRoleTabs() {
  for (const button of elements.roleTabs) {
    button.classList.toggle("active", button.dataset.role === activeRole);
  }
}

function performFormatCommand(command, value) {
  if (layoutState.markdownViewEnabled) {
    return;
  }
  elements.editorSurface.focus();
  document.execCommand(command, false, value || null);
  syncStateFromEditorSurface();
}

function toggleFocusMode() {
  const focusModeEnabled = layoutState.leftPaneCollapsed && layoutState.rightPaneCollapsed;
  layoutState = {
    ...layoutState,
    leftPaneCollapsed: !focusModeEnabled,
    rightPaneCollapsed: !focusModeEnabled,
  };
  renderLayout();
  setStatus(focusModeEnabled ? "Focus mode off." : "Focus mode on.");
}

function isInEditorSurface(target) {
  return target instanceof Element && elements.editorSurface.contains(target);
}

function renderLayout() {
  const leftWidth = layoutState.leftPaneCollapsed ? PANE_LIMITS.collapsedWidth : paneWidths.left;
  const rightWidth = layoutState.rightPaneCollapsed ? PANE_LIMITS.collapsedWidth : paneWidths.right;
  elements.shell.style.setProperty("--left-pane-width", `${leftWidth}px`);
  elements.shell.style.setProperty("--right-pane-width", `${rightWidth}px`);

  elements.shell.classList.toggle("left-collapsed", layoutState.leftPaneCollapsed);
  elements.shell.classList.toggle("right-collapsed", layoutState.rightPaneCollapsed);
  elements.editorToolbar.classList.toggle("hidden", layoutState.toolbarHidden);

  const markdownEnabled = layoutState.markdownViewEnabled;
  elements.editorSurface.hidden = markdownEnabled;
  elements.markdownPreview.hidden = !markdownEnabled;
  if (markdownEnabled) {
    elements.markdownPreview.textContent = state.editorText;
  }

  elements.leftPaneToggle.setAttribute("aria-expanded", String(!layoutState.leftPaneCollapsed));
  elements.rightPaneToggle.setAttribute("aria-expanded", String(!layoutState.rightPaneCollapsed));
  elements.toolbarToggle.setAttribute("aria-expanded", String(!layoutState.toolbarHidden));
  elements.markdownToggle.setAttribute("aria-expanded", String(layoutState.markdownViewEnabled));
  elements.leftResizeHandle.setAttribute("aria-valuenow", String(Math.round(leftWidth)));
  elements.rightResizeHandle.setAttribute("aria-valuenow", String(Math.round(rightWidth)));

  setToggleButtonMetadata(elements.leftPaneToggle, layoutState.leftPaneCollapsed ? "Show Sidebar" : "Hide Sidebar");
  setToggleButtonMetadata(
    elements.rightPaneToggle,
    layoutState.rightPaneCollapsed ? "Show Assistant Sidebar" : "Hide Assistant Sidebar",
  );
}

function finishPaneResize() {
  if (!resizeSession) {
    return;
  }
  resizeSession.handle.classList.remove("active");
  resizeSession = null;
  elements.shell.classList.remove("resizing");
  window.removeEventListener("pointermove", onPaneResizeMove);
  window.removeEventListener("pointerup", finishPaneResize);
  persistPaneWidths();
}

function onPaneResizeMove(event) {
  if (!resizeSession) {
    return;
  }

  if (resizeSession.side === "left") {
    const rawNext = resizeSession.startWidth + (event.clientX - resizeSession.startX);
    if (rawNext <= PANE_LIMITS.hideThreshold) {
      layoutState = { ...layoutState, leftPaneCollapsed: true };
    } else {
      paneWidths.left = clamp(rawNext, PANE_LIMITS.leftMin, PANE_LIMITS.leftMax);
      layoutState = { ...layoutState, leftPaneCollapsed: false };
    }
  } else {
    const rawNext = resizeSession.startWidth + (resizeSession.startX - event.clientX);
    if (rawNext <= PANE_LIMITS.hideThreshold) {
      layoutState = { ...layoutState, rightPaneCollapsed: true };
    } else {
      paneWidths.right = clamp(rawNext, PANE_LIMITS.rightMin, PANE_LIMITS.rightMax);
      layoutState = { ...layoutState, rightPaneCollapsed: false };
    }
  }

  renderLayout();
}

function startPaneResize(side, event) {
  if (event.button !== 0) {
    return;
  }
  event.preventDefault();

  const handle = side === "left" ? elements.leftResizeHandle : elements.rightResizeHandle;
  const startWidth =
    side === "left"
      ? (layoutState.leftPaneCollapsed ? PANE_LIMITS.leftMin : paneWidths.left)
      : (layoutState.rightPaneCollapsed ? PANE_LIMITS.rightMin : paneWidths.right);

  resizeSession = {
    side,
    handle,
    startX: event.clientX,
    startWidth,
  };
  handle.classList.add("active");
  elements.shell.classList.add("resizing");
  window.addEventListener("pointermove", onPaneResizeMove);
  window.addEventListener("pointerup", finishPaneResize);
}

function setPreferencesTab(tab) {
  activePreferencesTab = tab;
  elements.prefsTabAppearance.classList.toggle("active", tab === "appearance");
  elements.prefsTabAi.classList.toggle("active", tab === "ai");
  elements.prefsTabGeneral.classList.toggle("active", tab === "general");

  elements.prefsPanelAppearance.hidden = tab !== "appearance";
  elements.prefsPanelAi.hidden = tab !== "ai";
  elements.prefsPanelGeneral.hidden = tab !== "general";
}

function renderSnapshotOptions() {
  const previousValue = elements.snapshotSelect.value;
  elements.snapshotSelect.innerHTML = "";
  const currentFileSnapshots = localSnapshots.filter(
    (snapshot) => snapshot.filePath === (state.currentFilePath || "draft-01.md"),
  );

  if (currentFileSnapshots.length === 0) {
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "No save points";
    elements.snapshotSelect.appendChild(option);
    return;
  }

  for (const snapshot of currentFileSnapshots) {
    const option = document.createElement("option");
    option.value = snapshot.id;
    option.textContent = `${snapshot.reason} · ${new Date(snapshot.createdAt).toLocaleString()}`;
    elements.snapshotSelect.appendChild(option);
  }

  if (previousValue) {
    elements.snapshotSelect.value = previousValue;
  }
}

function applyDesignTokens() {
  const rootStyle = document.documentElement.style;
  const tokens = { ...toThemeCssVars(themeState), ...toTypographyCssVars(typographyState) };
  for (const [name, value] of Object.entries(tokens)) {
    rootStyle.setProperty(name, value);
  }

  elements.themeModeSelect.value = themeState.mode;
  elements.customBackgroundInput.value = themeState.customBackground;
  elements.fontSizeInput.value = String(typographyState.fontSize);
  elements.lineHeightInput.value = String(typographyState.lineHeight);
  elements.paragraphSpacingInput.value = String(typographyState.paragraphSpacing);
}

function hydrateSettingsInputs() {
  elements.writerModelInput.value = settingsState.roleModels.writer || "";
  elements.reviewerModelInput.value = settingsState.roleModels.reviewer || "";
  elements.grammarModelInput.value = settingsState.roleModels.grammar || "";
}

function renderMemoryList() {
  const localLines = listReadableMemory(memoryStore, {
    projectId: state.projectName,
    role: activeRole,
  });
  elements.memoryList.textContent = localLines.length
    ? localLines.join("\n")
    : `No memory captured yet for ${activeRole}.`;
}

async function loadSnapshotsForCurrentFile() {
  const filePath = state.currentFilePath || "draft-01.md";
  if (!isTauriRuntime()) {
    renderSnapshotOptions();
    return;
  }

  try {
    const remote = await listRemoteSnapshots(state.projectName, filePath);
    localSnapshots = [
      ...localSnapshots.filter((snapshot) => snapshot.filePath !== filePath),
      ...remote.map((snapshot) => ({
        id: snapshot.id,
        filePath: snapshot.filePath,
        content: snapshot.content,
        reason: snapshot.reason,
        createdAt: snapshot.createdAt,
      })),
    ];
  } catch (_error) {
    // Keep local snapshots.
  }
  renderSnapshotOptions();
}

async function captureSnapshot(reason, content) {
  const payload = {
    projectId: state.projectName,
    filePath: state.currentFilePath || "draft-01.md",
    content,
    reason,
  };

  if (isTauriRuntime()) {
    try {
      const snapshot = await createRemoteSnapshot(
        payload.projectId,
        payload.filePath,
        payload.content,
        payload.reason,
      );
      localSnapshots = [
        ...localSnapshots.filter((item) => item.filePath !== payload.filePath),
        {
          id: snapshot.id,
          filePath: snapshot.filePath,
          content: snapshot.content,
          reason: snapshot.reason,
          createdAt: snapshot.createdAt,
        },
      ];
      await loadSnapshotsForCurrentFile();
      return;
    } catch (_error) {
      // fall back to local snapshots
    }
  }

  localSnapshots.unshift({
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    filePath: payload.filePath,
    content: payload.content,
    reason: payload.reason,
    createdAt: new Date().toISOString(),
  });
  renderSnapshotOptions();
}

function waitForPermissionDecision(promptText) {
  elements.permissionPromptText.textContent = promptText;
  elements.permissionAlwaysAllowInput.checked = false;
  elements.permissionPrompt.hidden = false;
  return new Promise((resolve) => {
    pendingPermissionResolve = resolve;
  });
}

async function ensureCrossFilePermissionIfNeeded(instruction) {
  if (!/context|other file|chapter|another document/i.test(instruction || "")) {
    return true;
  }

  const key = {
    projectId: state.projectName,
    role: activeRole,
    permissionType: "cross_file_read",
  };

  if (isTauriRuntime()) {
    try {
      const decision = await getCrossFilePermission(key.projectId, key.role);
      if (decision.alwaysAllow) {
        return true;
      }
    } catch (_error) {
      // fall through
    }
  }

  const decision = getPermissionDecision(permissionState, key);
  if (decision.alwaysAllow) {
    return true;
  }

  permissionState = recordPermissionPromptShown(permissionState, key);
  const response = await waitForPermissionDecision(
    "Assistant wants to read another document for better context. Allow?",
  );

  if (response.alwaysAllow) {
    permissionState = setAlwaysAllow(permissionState, { ...key, value: true });
    if (isTauriRuntime()) {
      try {
        await setCrossFilePermission(key.projectId, key.role, true);
      } catch (_error) {
        // local permission is still set
      }
    }
  }

  return response.allowed;
}

async function recordMetricEvent(metricKey) {
  metricsState = incrementMetric(metricsState, metricKey);
  if (isTauriRuntime()) {
    try {
      await recordRemoteMetric(state.projectName, metricKey);
    } catch (_error) {
      // local fallback
    }
  }
}

async function getAcceptanceRatio() {
  if (isTauriRuntime()) {
    try {
      const ratio = await getRemoteAcceptanceRatio(state.projectName);
      return ratio.acceptanceRatio || 0;
    } catch (_error) {
      // local fallback
    }
  }
  return getLocalAcceptanceRatio(metricsState);
}

function simulateRewrite(selectedText, { instruction }) {
  const concise = selectedText
    .replace(/\b(very|really|quite|basically|actually)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (/concise|short|tight/i.test(instruction)) {
    return concise;
  }

  if (/stronger|clear/i.test(instruction)) {
    return `${concise} This revision sharpens the core claim.`;
  }

  return `${concise} (revised)`;
}

function renderWorkspace() {
  elements.projectBadge.textContent = state.projectName || "No project";
  elements.currentFileLabel.textContent = state.currentFilePath || "(no file)";
  elements.documentTitleInput.value = state.currentFilePath || "";
  elements.styleSummary.textContent = formatStyleSummary(state.styleRules);

  renderFileList();
  renderReviewList();
  renderChatLog();
  renderRoleTabs();
  renderLayout();
  renderSnapshotOptions();
  applyDesignTokens();
  hydrateSettingsInputs();
  renderMemoryList();
}

function setOnboardingVisible(visible) {
  elements.onboardingView.hidden = !visible;
  elements.shell.hidden = visible;
}

async function startProject(projectData) {
  state = createEditorState(projectData);
  renderEditorSurfaceFromState();
  await loadSnapshotsForCurrentFile();
  setOnboardingVisible(false);
  onboardingDone = true;
  persistStored("onboardingDone", true);
  renderWorkspace();
  setStatus("Project ready. Shortcuts: Cmd/Ctrl+B I U, Cmd/Ctrl+S, Cmd/Ctrl+\\, Cmd/Ctrl+Shift+\\, Alt+F.");
}

if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
  themeState = setSystemPreference(themeState, "dark");
}

elements.startSampleButton.addEventListener("click", async () => {
  await startProject(SAMPLE_PROJECT);
});

elements.startBlankButton.addEventListener("click", async () => {
  await startProject(createBlankProject(elements.newProjectNameInput.value.trim()));
});

elements.leftPaneToggle.addEventListener("click", () => {
  layoutState = toggleLeftPane(layoutState);
  renderLayout();
  setStatus(layoutState.leftPaneCollapsed ? "Document pane hidden." : "Document pane shown.");
});

elements.rightPaneToggle.addEventListener("click", () => {
  layoutState = toggleRightPane(layoutState);
  renderLayout();
  setStatus(layoutState.rightPaneCollapsed ? "Assistant pane hidden." : "Assistant pane shown.");
});

elements.leftResizeHandle.addEventListener("pointerdown", (event) => {
  startPaneResize("left", event);
});

elements.rightResizeHandle.addEventListener("pointerdown", (event) => {
  startPaneResize("right", event);
});

function resizePaneWithKeyboard(side, direction) {
  if (side === "left") {
    const next = (layoutState.leftPaneCollapsed ? PANE_LIMITS.leftMin : paneWidths.left) + direction * 16;
    if (next <= PANE_LIMITS.hideThreshold) {
      layoutState = { ...layoutState, leftPaneCollapsed: true };
    } else {
      paneWidths.left = clamp(next, PANE_LIMITS.leftMin, PANE_LIMITS.leftMax);
      layoutState = { ...layoutState, leftPaneCollapsed: false };
    }
  } else {
    const next = (layoutState.rightPaneCollapsed ? PANE_LIMITS.rightMin : paneWidths.right) + direction * 16;
    if (next <= PANE_LIMITS.hideThreshold) {
      layoutState = { ...layoutState, rightPaneCollapsed: true };
    } else {
      paneWidths.right = clamp(next, PANE_LIMITS.rightMin, PANE_LIMITS.rightMax);
      layoutState = { ...layoutState, rightPaneCollapsed: false };
    }
  }
  renderLayout();
  persistPaneWidths();
}

elements.leftResizeHandle.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    resizePaneWithKeyboard("left", -1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    resizePaneWithKeyboard("left", 1);
  }
});

elements.rightResizeHandle.addEventListener("keydown", (event) => {
  if (event.key === "ArrowLeft") {
    event.preventDefault();
    resizePaneWithKeyboard("right", 1);
  } else if (event.key === "ArrowRight") {
    event.preventDefault();
    resizePaneWithKeyboard("right", -1);
  }
});

elements.toolbarToggle.addEventListener("click", () => {
  layoutState = toggleToolbar(layoutState);
  renderLayout();
  setStatus(layoutState.toolbarHidden ? "Formatting toolbar hidden." : "Formatting toolbar shown.");
});

elements.markdownToggle.addEventListener("click", () => {
  layoutState = toggleMarkdownView(layoutState);
  renderLayout();
  setStatus(layoutState.markdownViewEnabled ? "Markdown view on." : "Markdown view off.");
});

elements.newFileButton.addEventListener("click", async () => {
  const path = nextFileName(state.files);
  state = addFile(state, path, "# New Draft\n\nStart writing.");
  renderEditorSurfaceFromState();
  await loadSnapshotsForCurrentFile();
  renderWorkspace();
  setStatus(`Created ${path}`);
});

elements.documentTitleInput.addEventListener("change", async () => {
  state = renameCurrentFile(state, elements.documentTitleInput.value);
  renderWorkspace();
  await loadSnapshotsForCurrentFile();
  if (state.lastError) {
    setStatus(state.lastError);
  } else {
    setStatus(`Renamed to ${state.currentFilePath}`);
  }
});

elements.editorToolbar.addEventListener("click", (event) => {
  const target = event.target.closest("button[data-command]");
  if (!target) {
    return;
  }
  performFormatCommand(target.dataset.command, target.dataset.value);
});

elements.editorSurface.addEventListener("input", () => {
  syncStateFromEditorSurface();
  setStatus("Draft updated.");
});

elements.rewriteButton.addEventListener("click", async () => {
  if (!isAiActionAllowed({ online: navigator.onLine })) {
    setStatus("AI actions are unavailable while offline.");
    return;
  }

  syncStateFromEditorSurface();
  const selection = getEditorSelectionOffsets();
  if (!selection || selection.end <= selection.start) {
    setStatus("Select text before requesting an AI rewrite.");
    return;
  }

  const instruction = elements.rewriteInstruction.value;
  const permissionGranted = await ensureCrossFilePermissionIfNeeded(instruction);
  if (!permissionGranted) {
    setStatus("Cross-file context request denied.");
    return;
  }

  state = createRewriteRequest(state, {
    selectionStart: selection.start,
    selectionEnd: selection.end,
    instruction,
    rewriteSelection: simulateRewrite,
  });

  if (!state.lastError) {
    await recordMetricEvent("suggestion_created");
    appendMemoryEventLocal(memoryStore, {
      projectId: state.projectName,
      role: activeRole,
      content: `Rewrite request: ${instruction || "Improve this text."}`,
    });
    if (isTauriRuntime()) {
      try {
        await appendMemoryEventRemote(
          state.projectName,
          activeRole,
          `Rewrite request: ${instruction || "Improve this text."}`,
        );
      } catch (_error) {
        // local fallback
      }
    }
  }

  renderWorkspace();
  if (state.lastError) {
    setStatus(state.lastError);
  } else {
    setStatus("Rewrite prepared. Review paragraph changes.");
  }
});

document.addEventListener("keydown", (event) => {
  const commandKey = event.metaKey || event.ctrlKey;
  const key = event.key.toLowerCase();

  if (event.key === "Escape") {
    if (!elements.settingsPanel.hidden) {
      elements.settingsPanel.hidden = true;
      setStatus("Settings closed.");
    } else if (!elements.permissionPrompt.hidden && pendingPermissionResolve) {
      elements.permissionPrompt.hidden = true;
      pendingPermissionResolve({ allowed: false, alwaysAllow: false });
      pendingPermissionResolve = null;
      setStatus("Permission denied.");
    }
    return;
  }

  if (event.altKey && key === "f") {
    event.preventDefault();
    toggleFocusMode();
    return;
  }

  if (!commandKey) {
    return;
  }

  if (key === "s") {
    event.preventDefault();
    if (!elements.shell.hidden) {
      elements.saveSnapshotButton.click();
    }
    return;
  }

  if (key === "\\") {
    event.preventDefault();
    layoutState = toggleLeftPane(layoutState);
    renderLayout();
    return;
  }

  if (event.shiftKey && key === "|") {
    event.preventDefault();
    layoutState = toggleRightPane(layoutState);
    renderLayout();
    return;
  }

  if (event.shiftKey && key === "m") {
    event.preventDefault();
    elements.markdownToggle.click();
    return;
  }

  if (event.shiftKey && key === "f") {
    event.preventDefault();
    elements.toolbarToggle.click();
    return;
  }

  if (key === "enter" && isInEditorSurface(event.target)) {
    event.preventDefault();
    elements.rewriteButton.click();
    return;
  }

  if (!isInEditorSurface(event.target)) {
    return;
  }

  if (key === "b") {
    event.preventDefault();
    performFormatCommand("bold");
  } else if (key === "i") {
    event.preventDefault();
    performFormatCommand("italic");
  } else if (key === "u") {
    event.preventDefault();
    performFormatCommand("underline");
  }
});

elements.applyChangesButton.addEventListener("click", async () => {
  const reviewSnapshot = state.activeReview;
  const beforeApplyText = state.editorText;
  state = applyReviewedChanges(state);
  if (state.activeReview) {
    renderWorkspace();
    setStatus(state.lastError || "Review is required.");
    return;
  }

  if (reviewSnapshot) {
    const acceptedCount = reviewSnapshot.changes.filter(
      (change) => change.type !== "unchanged" && change.decision === "accept",
    ).length;
    const rejectedCount = reviewSnapshot.changes.filter(
      (change) => change.type !== "unchanged" && change.decision === "reject",
    ).length;
    for (let index = 0; index < acceptedCount; index += 1) {
      await recordMetricEvent("suggestion_accepted");
    }
    for (let index = 0; index < rejectedCount; index += 1) {
      await recordMetricEvent("suggestion_rejected");
    }
  }

  renderEditorSurfaceFromState();
  await captureSnapshot("auto-ai-apply", beforeApplyText);
  renderWorkspace();
  const ratio = await getAcceptanceRatio();
  setStatus(`Applied accepted changes. Acceptance rate: ${(ratio * 100).toFixed(0)}%.`);
});

elements.saveSnapshotButton.addEventListener("click", async () => {
  syncStateFromEditorSurface();
  await captureSnapshot("manual-save", state.editorText);
  renderWorkspace();
  setStatus("Manual save point created.");
});

elements.restoreSnapshotButton.addEventListener("click", async () => {
  const selectedId = elements.snapshotSelect.value;
  if (!selectedId) {
    setStatus("No snapshot selected.");
    return;
  }

  let restoredContent = null;
  if (isTauriRuntime()) {
    try {
      const snapshot = await restoreRemoteSnapshot(selectedId);
      restoredContent = snapshot.content;
    } catch (_error) {
      // local fallback
    }
  }

  if (restoredContent === null) {
    const local = localSnapshots.find((snapshot) => snapshot.id === selectedId);
    if (!local) {
      setStatus("Unable to restore snapshot.");
      return;
    }
    restoredContent = local.content;
  }

  state = setEditorText(state, restoredContent);
  renderEditorSurfaceFromState();
  renderWorkspace();
  setStatus("Snapshot restored.");
});

elements.openSettingsButton.addEventListener("click", async () => {
  if (isTauriRuntime()) {
    try {
      settingsState = createSettingsState(await loadSettingsFromTauri());
      const memoryEvents = await listMemoryEventsRemote(state.projectName, activeRole);
      elements.memoryList.textContent = memoryEvents.length
        ? memoryEvents.map((event) => `[${event.createdAt}] ${event.content}`).join("\n")
        : `No memory captured yet for ${activeRole}.`;
    } catch (_error) {
      renderMemoryList();
    }
  } else {
    renderMemoryList();
  }
  setPreferencesTab(activePreferencesTab);
  elements.settingsPanel.hidden = false;
  hydrateSettingsInputs();
});

elements.closeSettingsButton.addEventListener("click", () => {
  elements.settingsPanel.hidden = true;
});

elements.settingsPanel.addEventListener("click", (event) => {
  if (event.target === elements.settingsPanel) {
    elements.settingsPanel.hidden = true;
  }
});

elements.prefsTabAppearance.addEventListener("click", () => {
  setPreferencesTab("appearance");
});

elements.prefsTabAi.addEventListener("click", () => {
  setPreferencesTab("ai");
});

elements.prefsTabGeneral.addEventListener("click", () => {
  setPreferencesTab("general");
});

elements.saveSettingsButton.addEventListener("click", async () => {
  settingsState = setRoleModel(settingsState, "writer", elements.writerModelInput.value.trim());
  settingsState = setRoleModel(settingsState, "reviewer", elements.reviewerModelInput.value.trim());
  settingsState = setRoleModel(settingsState, "grammar", elements.grammarModelInput.value.trim());
  settingsState = setProviderConfig(settingsState, elements.providerIdInput.value.trim(), {
    baseUrl: elements.providerBaseUrlInput.value.trim() || null,
    compatibility: elements.providerCompatibilityInput.value,
  });
  persistStored("settings", settingsState);

  if (isTauriRuntime()) {
    try {
      await saveSettingsToTauri(settingsState);
    } catch (_error) {
      setStatus("Saved local settings. Desktop sync unavailable.");
      return;
    }
  }
  setStatus("Settings saved.");
});

elements.saveApiKeyButton.addEventListener("click", async () => {
  const providerId = elements.providerIdInput.value.trim();
  const apiKey = elements.providerApiKeyInput.value;
  if (!providerId || !apiKey) {
    setStatus("Provider ID and API key are required.");
    return;
  }
  if (!isTauriRuntime()) {
    setStatus("API key save is available only in the desktop app.");
    return;
  }

  try {
    await setProviderApiKeyInTauri(providerId, apiKey);
    elements.providerApiKeyInput.value = "";
    setStatus("API key saved to secure storage.");
  } catch (_error) {
    setStatus("Unable to save API key.");
  }
});

elements.testConnectionButton.addEventListener("click", async () => {
  if (!isTauriRuntime()) {
    setStatus("Connection tests require desktop runtime.");
    return;
  }
  try {
    const result = await testProviderConnection(activeRole);
    settingsState = setConnectionStatus(settingsState, activeRole, result);
    setStatus(result.ok ? `${activeRole} connection OK (${result.provider})` : `${activeRole} failed: ${result.message}`);
  } catch (_error) {
    setStatus("Connection test failed.");
  }
});

for (const roleTab of elements.roleTabs) {
  roleTab.addEventListener("click", () => {
    activeRole = roleTab.dataset.role;
    renderRoleTabs();
    renderMemoryList();
    setStatus(`Role switched to ${activeRole}.`);
  });
}

elements.themeModeSelect.addEventListener("change", (event) => {
  themeState = setThemeMode(themeState, event.target.value);
  persistStored("theme", themeState);
  applyDesignTokens();
  if (themeState.lastError) {
    setStatus(themeState.lastError);
  }
});

elements.customBackgroundInput.addEventListener("input", (event) => {
  themeState = setCustomBackground(themeState, event.target.value);
  persistStored("theme", themeState);
  applyDesignTokens();
  if (themeState.lastError) {
    setStatus(themeState.lastError);
  } else if (themeState.mode === "custom") {
    setStatus("Custom background applied.");
  }
});

elements.fontSizeInput.addEventListener("input", (event) => {
  typographyState = setFontSize(typographyState, event.target.value);
  persistStored("typography", typographyState);
  applyDesignTokens();
});

elements.lineHeightInput.addEventListener("input", (event) => {
  typographyState = setLineHeight(typographyState, event.target.value);
  persistStored("typography", typographyState);
  applyDesignTokens();
});

elements.paragraphSpacingInput.addEventListener("input", (event) => {
  typographyState = setParagraphSpacing(typographyState, event.target.value);
  persistStored("typography", typographyState);
  applyDesignTokens();
});

elements.permissionAllowButton.addEventListener("click", () => {
  elements.permissionPrompt.hidden = true;
  if (pendingPermissionResolve) {
    pendingPermissionResolve({
      allowed: true,
      alwaysAllow: elements.permissionAlwaysAllowInput.checked,
    });
    pendingPermissionResolve = null;
  }
});

elements.permissionDenyButton.addEventListener("click", () => {
  elements.permissionPrompt.hidden = true;
  if (pendingPermissionResolve) {
    pendingPermissionResolve({
      allowed: false,
      alwaysAllow: false,
    });
    pendingPermissionResolve = null;
  }
});

elements.permissionPrompt.addEventListener("click", (event) => {
  if (event.target === elements.permissionPrompt && pendingPermissionResolve) {
    elements.permissionPrompt.hidden = true;
    pendingPermissionResolve({ allowed: false, alwaysAllow: false });
    pendingPermissionResolve = null;
  }
});

if (onboardingDone) {
  startProject(SAMPLE_PROJECT).catch(() => {
    setOnboardingVisible(true);
    setStatus("Start a project to begin writing.");
  });
} else {
  setOnboardingVisible(true);
  applyDesignTokens();
  setStatus("Welcome. Start a project to begin.");
}

if (isTauriRuntime()) {
  setStatus("Desktop backend connected.");
}
