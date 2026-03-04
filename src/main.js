import { isTauriRuntime } from "./bridge/tauri-project.js";
import {
  loadSettings as loadSettingsFromTauri,
  saveSettings as saveSettingsToTauri,
  setProviderApiKey as setProviderApiKeyInTauri,
  testProviderConnection,
} from "./bridge/tauri-settings.js";
import { formatStyleSummary } from "./core/style-rules.js";
import {
  createLayoutState,
  toggleLeftPane,
  toggleMarkdownView,
  toggleRightPane,
  toggleToolbar,
} from "./ui/layout-state.js";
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
import {
  createSettingsState,
  setConnectionStatus,
  setProviderConfig,
  setRoleModel,
} from "./ui/settings-state.js";
import {
  createPermissionState,
  getPermissionDecision,
  recordPermissionPromptShown,
  setAlwaysAllow,
} from "./ui/permission-state.js";
import {
  applyReviewDecision,
  applyReviewedChanges,
  createEditorState,
  createRewriteRequest,
  setEditorText,
  switchFile,
} from "./ui/editor-state.js";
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
  getCrossFilePermission,
  setCrossFilePermission,
} from "./bridge/tauri-permissions.js";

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

let state = createEditorState(SAMPLE_PROJECT);
let layoutState = createLayoutState();
let themeState = createThemeState(loadStored("theme", {}));
let typographyState = createTypographyState(loadStored("typography", {}));
let settingsState = createSettingsState(loadStored("settings", {}));
let permissionState = createPermissionState();
const memoryStore = createMemoryStore();
let pendingPermissionResolve = null;
let localSnapshots = [];
let metricsState = createMetricsState();

const elements = {
  projectBadge: document.getElementById("projectBadge"),
  shell: document.getElementById("shell"),
  leftPane: document.getElementById("leftPane"),
  rightPane: document.getElementById("rightPane"),
  editorToolbar: document.getElementById("editorToolbar"),
  saveSnapshotButton: document.getElementById("saveSnapshotButton"),
  snapshotSelect: document.getElementById("snapshotSelect"),
  restoreSnapshotButton: document.getElementById("restoreSnapshotButton"),
  markdownPreview: document.getElementById("markdownPreview"),
  leftPaneToggle: document.getElementById("leftPaneToggle"),
  rightPaneToggle: document.getElementById("rightPaneToggle"),
  toolbarToggle: document.getElementById("toolbarToggle"),
  markdownToggle: document.getElementById("markdownToggle"),
  openSettingsButton: document.getElementById("openSettingsButton"),
  settingsPanel: document.getElementById("settingsPanel"),
  permissionPrompt: document.getElementById("permissionPrompt"),
  permissionPromptText: document.getElementById("permissionPromptText"),
  permissionAlwaysAllowInput: document.getElementById("permissionAlwaysAllowInput"),
  permissionAllowButton: document.getElementById("permissionAllowButton"),
  permissionDenyButton: document.getElementById("permissionDenyButton"),
  closeSettingsButton: document.getElementById("closeSettingsButton"),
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
  memoryList: document.getElementById("memoryList"),
  themeModeSelect: document.getElementById("themeModeSelect"),
  customBackgroundInput: document.getElementById("customBackgroundInput"),
  fontSizeInput: document.getElementById("fontSizeInput"),
  lineHeightInput: document.getElementById("lineHeightInput"),
  paragraphSpacingInput: document.getElementById("paragraphSpacingInput"),
  fileList: document.getElementById("fileList"),
  currentFileLabel: document.getElementById("currentFileLabel"),
  editorInput: document.getElementById("editorInput"),
  styleSummary: document.getElementById("styleSummary"),
  rewriteInstruction: document.getElementById("rewriteInstruction"),
  rewriteButton: document.getElementById("rewriteButton"),
  reviewList: document.getElementById("reviewList"),
  applyChangesButton: document.getElementById("applyChangesButton"),
  chatLog: document.getElementById("chatLog"),
  statusBar: document.getElementById("statusBar"),
};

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
    // Ignore persistence failures in restricted runtimes.
  }
}

function setStatus(message) {
  elements.statusBar.textContent = message;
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
    button.addEventListener("click", () => {
      state = switchFile(state, file.path);
      render();
      setStatus(`Opened ${file.path}`);
    });
    elements.fileList.appendChild(button);
  }
}

function renderChatLog() {
  if (state.chatMessages.length === 0) {
    elements.chatLog.innerHTML =
      '<p class="chat-message"><strong>Assistant:</strong> Select text and ask for a rewrite.</p>';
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
      '<p class="chat-message"><strong>Assistant:</strong> No pending diff review.</p>';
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

function renderLayout() {
  elements.shell.classList.toggle("left-collapsed", layoutState.leftPaneCollapsed);
  elements.shell.classList.toggle("right-collapsed", layoutState.rightPaneCollapsed);
  elements.leftPane.hidden = layoutState.leftPaneCollapsed;
  elements.rightPane.hidden = layoutState.rightPaneCollapsed;

  elements.editorToolbar.classList.toggle("hidden", layoutState.toolbarHidden);

  const markdownEnabled = layoutState.markdownViewEnabled;
  elements.editorInput.hidden = markdownEnabled;
  elements.markdownPreview.hidden = !markdownEnabled;
  if (markdownEnabled) {
    elements.markdownPreview.textContent = state.editorText;
  }

  elements.leftPaneToggle.setAttribute("aria-expanded", String(!layoutState.leftPaneCollapsed));
  elements.rightPaneToggle.setAttribute("aria-expanded", String(!layoutState.rightPaneCollapsed));
  elements.toolbarToggle.setAttribute("aria-expanded", String(!layoutState.toolbarHidden));
  elements.markdownToggle.setAttribute("aria-expanded", String(layoutState.markdownViewEnabled));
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

function renderLocalMemory() {
  const lines = listReadableMemory(memoryStore, {
    projectId: state.projectName,
    role: "writer",
  });
  elements.memoryList.textContent = lines.length > 0 ? lines.join("\n") : "No memory captured yet.";
}

function renderSnapshotOptions() {
  const previousValue = elements.snapshotSelect.value;
  elements.snapshotSelect.innerHTML = "";

  for (const snapshot of localSnapshots) {
    const option = document.createElement("option");
    option.value = snapshot.id;
    option.textContent = `${snapshot.reason} · ${new Date(snapshot.createdAt).toLocaleString()}`;
    elements.snapshotSelect.appendChild(option);
  }

  if (localSnapshots.length === 0) {
    const emptyOption = document.createElement("option");
    emptyOption.value = "";
    emptyOption.textContent = "No save points";
    elements.snapshotSelect.appendChild(emptyOption);
  }

  if (previousValue) {
    elements.snapshotSelect.value = previousValue;
  }
}

async function captureSnapshot(reason, content) {
  const payload = {
    projectId: state.projectName,
    filePath: state.currentFilePath || "draft.md",
    content,
    reason,
  };

  if (isTauriRuntime()) {
    try {
      const remoteSnapshot = await createRemoteSnapshot(
        payload.projectId,
        payload.filePath,
        payload.content,
        payload.reason,
      );
      const remoteList = await listRemoteSnapshots(payload.projectId, payload.filePath);
      localSnapshots = remoteList.map((snapshot) => ({
        id: snapshot.id,
        reason: snapshot.reason,
        content: snapshot.content,
        createdAt: snapshot.createdAt,
      }));
      renderSnapshotOptions();
      return remoteSnapshot;
    } catch (_error) {
      // Fall through to local snapshots when desktop persistence fails.
    }
  }

  const localSnapshot = {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    reason,
    content,
    createdAt: new Date().toISOString(),
  };
  localSnapshots = [localSnapshot, ...localSnapshots].slice(0, 100);
  renderSnapshotOptions();
  return localSnapshot;
}

async function recordMetricEvent(metricKey) {
  metricsState = incrementMetric(metricsState, metricKey);
  if (isTauriRuntime()) {
    try {
      await recordRemoteMetric(state.projectName, metricKey);
    } catch (_error) {
      // Keep local metric state when desktop persistence fails.
    }
  }
}

async function getAcceptanceRatio() {
  if (isTauriRuntime()) {
    try {
      const result = await getRemoteAcceptanceRatio(state.projectName);
      return result.acceptanceRatio || 0;
    } catch (_error) {
      // Use local metric fallback.
    }
  }
  return getLocalAcceptanceRatio(metricsState);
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
  if (!/context|other file|chapter/i.test(instruction || "")) {
    return true;
  }

  const key = {
    projectId: state.projectName,
    role: "writer",
    permissionType: "cross_file_read",
  };

  if (isTauriRuntime()) {
    try {
      const decision = await getCrossFilePermission(key.projectId, key.role);
      if (decision.alwaysAllow) {
        return true;
      }
    } catch (_error) {
      // Fall through to local prompt state.
    }
  }

  const decision = getPermissionDecision(permissionState, key);
  if (decision.alwaysAllow) {
    return true;
  }

  permissionState = recordPermissionPromptShown(permissionState, key);
  const response = await waitForPermissionDecision(
    "Agent wants to read other files for better context. Allow this request?",
  );
  if (response.alwaysAllow) {
    permissionState = setAlwaysAllow(permissionState, { ...key, value: true });
    if (isTauriRuntime()) {
      try {
        await setCrossFilePermission(key.projectId, key.role, true);
      } catch (_error) {
        // Local permission remains active.
      }
    }
  }
  return response.allowed;
}

function render() {
  elements.projectBadge.textContent = state.projectName;
  elements.currentFileLabel.textContent = state.currentFilePath ?? "(no file)";
  elements.styleSummary.textContent = formatStyleSummary(state.styleRules);

  if (elements.editorInput.value !== state.editorText) {
    elements.editorInput.value = state.editorText;
  }

  renderFileList();
  renderReviewList();
  renderChatLog();
  renderLayout();
  applyDesignTokens();
  hydrateSettingsInputs();
  renderLocalMemory();
  renderSnapshotOptions();

  if (state.lastError) {
    setStatus(state.lastError);
  }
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
    return `${concise} This version emphasizes a clearer claim.`;
  }

  return `${concise} (revised)`;
}

elements.editorInput.addEventListener("input", (event) => {
  state = setEditorText(state, event.target.value);
  if (layoutState.markdownViewEnabled) {
    elements.markdownPreview.textContent = state.editorText;
  }
  setStatus("Draft updated");
});

elements.rewriteButton.addEventListener("click", async () => {
  const instruction = elements.rewriteInstruction.value;
  if (!isAiActionAllowed({ online: navigator.onLine })) {
    setStatus("AI actions are unavailable while offline.");
    return;
  }

  const permissionGranted = await ensureCrossFilePermissionIfNeeded(instruction);
  if (!permissionGranted) {
    setStatus("Cross-file context request denied.");
    return;
  }

  state = createRewriteRequest(state, {
    selectionStart: elements.editorInput.selectionStart,
    selectionEnd: elements.editorInput.selectionEnd,
    instruction,
    rewriteSelection: simulateRewrite,
  });

  if (!state.lastError) {
    await recordMetricEvent("suggestion_created");
    appendMemoryEventLocal(memoryStore, {
      projectId: state.projectName,
      role: "writer",
      content: `Rewrite request: ${instruction || "Improve this text."}`,
    });
    if (isTauriRuntime()) {
      try {
        await appendMemoryEventRemote(
          state.projectName,
          "writer",
          `Rewrite request: ${instruction || "Improve this text."}`,
        );
      } catch (_error) {
        // Keep local memory as fallback when desktop persistence fails.
      }
    }
  }

  render();
});

elements.applyChangesButton.addEventListener("click", async () => {
  const reviewSnapshot = state.activeReview;
  const beforeApplyText = state.editorText;
  state = applyReviewedChanges(state);
  render();
  if (state.activeReview) {
    setStatus(state.lastError || "Review required.");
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

  await captureSnapshot("auto-ai-apply", beforeApplyText);
  const ratio = await getAcceptanceRatio();
  setStatus(`Accepted paragraph changes applied. Acceptance rate: ${(ratio * 100).toFixed(0)}%.`);
});

elements.saveSnapshotButton.addEventListener("click", async () => {
  await captureSnapshot("manual-save", state.editorText);
  setStatus("Save point created.");
});

elements.restoreSnapshotButton.addEventListener("click", async () => {
  const selectedId = elements.snapshotSelect.value;
  if (!selectedId) {
    setStatus("No snapshot selected.");
    return;
  }

  if (isTauriRuntime()) {
    try {
      const snapshot = await restoreRemoteSnapshot(selectedId);
      state = setEditorText(state, snapshot.content);
      render();
      setStatus("Snapshot restored.");
      return;
    } catch (_error) {
      // Fall back to local snapshot list.
    }
  }

  const local = localSnapshots.find((snapshot) => snapshot.id === selectedId);
  if (!local) {
    setStatus("Unable to restore selected snapshot.");
    return;
  }
  state = setEditorText(state, local.content);
  render();
  setStatus("Snapshot restored.");
});

elements.leftPaneToggle.addEventListener("click", () => {
  layoutState = toggleLeftPane(layoutState);
  renderLayout();
});

elements.rightPaneToggle.addEventListener("click", () => {
  layoutState = toggleRightPane(layoutState);
  renderLayout();
});

elements.toolbarToggle.addEventListener("click", () => {
  layoutState = toggleToolbar(layoutState);
  renderLayout();
});

elements.markdownToggle.addEventListener("click", () => {
  layoutState = toggleMarkdownView(layoutState);
  renderLayout();
});

if (window.matchMedia?.("(prefers-color-scheme: dark)").matches) {
  themeState = setSystemPreference(themeState, "dark");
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

elements.openSettingsButton.addEventListener("click", async () => {
  if (isTauriRuntime()) {
    try {
      settingsState = createSettingsState(await loadSettingsFromTauri());
      const events = await listMemoryEventsRemote(state.projectName, "writer");
      elements.memoryList.textContent = events.length
        ? events.map((event) => `[${event.createdAt}] ${event.content}`).join("\n")
        : "No memory captured yet.";
    } catch (_error) {
      // Keep local settings if tauri command is unavailable.
      renderLocalMemory();
    }
  } else {
    renderLocalMemory();
  }
  elements.settingsPanel.hidden = false;
  hydrateSettingsInputs();
});

elements.closeSettingsButton.addEventListener("click", () => {
  elements.settingsPanel.hidden = true;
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
      setStatus("Saved local settings. Desktop sync is unavailable.");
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
    setStatus("Connection tests require the desktop app.");
    return;
  }
  try {
    const result = await testProviderConnection("writer");
    settingsState = setConnectionStatus(settingsState, "writer", result);
    setStatus(result.ok ? `Connection OK (${result.provider})` : `Connection failed: ${result.message}`);
  } catch (_error) {
    setStatus("Connection test failed.");
  }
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

render();
setStatus(isTauriRuntime() ? "WriteRight ready (desktop backend connected)" : "WriteRight ready");
