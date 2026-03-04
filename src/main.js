import { formatStyleSummary } from "./core/style-rules.js";
import {
  applyReviewDecision,
  applyReviewedChanges,
  createEditorState,
  createRewriteRequest,
  setEditorText,
  switchFile,
} from "./ui/editor-state.js";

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

const elements = {
  projectBadge: document.getElementById("projectBadge"),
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
  setStatus("Draft updated");
});

elements.rewriteButton.addEventListener("click", () => {
  const instruction = elements.rewriteInstruction.value;
  state = createRewriteRequest(state, {
    selectionStart: elements.editorInput.selectionStart,
    selectionEnd: elements.editorInput.selectionEnd,
    instruction,
    rewriteSelection: simulateRewrite,
  });
  render();
});

elements.applyChangesButton.addEventListener("click", () => {
  state = applyReviewedChanges(state);
  render();
  setStatus("Accepted paragraph changes have been applied.");
});

render();
setStatus("WriteRight ready");
