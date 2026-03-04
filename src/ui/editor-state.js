import { buildAgentContext } from "../core/ai-context.js";
import {
  buildParagraphReview,
  materializeReviewedText,
  setChangeDecision,
} from "../core/paragraph-review.js";

function cloneFiles(files = []) {
  return files.map((file) => ({ ...file }));
}

function getFileByPath(files, filePath) {
  return files.find((file) => file.path === filePath) ?? null;
}

function updateFileContent(files, filePath, content) {
  return files.map((file) => (file.path === filePath ? { ...file, content } : file));
}

function defaultRewriteSelection(selectedText, { instruction }) {
  const concise = selectedText
    .replace(/\b(very|really|quite|basically|actually)\b/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (/concise|short/i.test(instruction || "")) {
    return concise;
  }

  return `${concise} (revised)`;
}

function mergeRewrittenSelection(prefix, rewrittenSelection, suffix) {
  let rewritten = rewrittenSelection;
  let rest = suffix;

  if (/[.!?]$/.test(rewrittenSelection) && /^[.!?]/.test(suffix)) {
    rest = suffix.slice(1);
  }

  if (!/[.!?]\s*$/.test(rewrittenSelection) && /^[a-zA-Z]/.test(suffix)) {
    rewritten = `${rewrittenSelection} `;
  }

  return `${prefix}${rewritten}${rest}`;
}

export function createEditorState(project) {
  const files = cloneFiles(project.files || []);
  const current = files[0] ?? { path: null, content: "" };

  return {
    projectName: project.name || "Untitled Project",
    styleRules: project.styleRules || {},
    files,
    currentFilePath: current.path,
    editorText: current.content || "",
    activeReview: null,
    chatMessages: [],
    lastError: null,
  };
}

export function switchFile(state, filePath) {
  const file = getFileByPath(state.files, filePath);
  if (!file) {
    return { ...state, lastError: `File not found: ${filePath}` };
  }

  return {
    ...state,
    currentFilePath: file.path,
    editorText: file.content,
    activeReview: null,
    lastError: null,
  };
}

export function setEditorText(state, text) {
  if (!state.currentFilePath) {
    return { ...state, editorText: text };
  }

  return {
    ...state,
    editorText: text,
    files: updateFileContent(state.files, state.currentFilePath, text),
    activeReview: null,
    lastError: null,
  };
}

export function createRewriteRequest(state, options) {
  const selectionStart = Number(options.selectionStart);
  const selectionEnd = Number(options.selectionEnd);
  const instruction = String(options.instruction || "").trim();

  if (!Number.isInteger(selectionStart) || !Number.isInteger(selectionEnd) || selectionEnd <= selectionStart) {
    return {
      ...state,
      lastError: "Select text before requesting an AI rewrite.",
      activeReview: null,
    };
  }

  const selectedText = state.editorText.slice(selectionStart, selectionEnd);
  if (selectedText.trim() === "") {
    return {
      ...state,
      lastError: "Select text before requesting an AI rewrite.",
      activeReview: null,
    };
  }

  const rewriteSelection = options.rewriteSelection || defaultRewriteSelection;
  const context = buildAgentContext({
    projectName: state.projectName,
    currentFilePath: state.currentFilePath,
    currentText: state.editorText,
    selectedText,
    request: instruction,
    styleRules: state.styleRules,
  });

  const rewrittenSelection = rewriteSelection(selectedText, { instruction, context });
  const proposedText = mergeRewrittenSelection(
    state.editorText.slice(0, selectionStart),
    rewrittenSelection,
    state.editorText.slice(selectionEnd),
  );

  const review = buildParagraphReview(state.editorText, proposedText);

  return {
    ...state,
    activeReview: review,
    chatMessages: [
      ...state.chatMessages,
      {
        role: "user",
        content: instruction || "Improve this text.",
      },
      {
        role: "assistant",
        content: "Draft prepared. Review paragraph changes and accept or reject.",
      },
    ],
    lastError: null,
  };
}

export function applyReviewDecision(state, changeId, decision) {
  if (!state.activeReview) {
    return state;
  }

  return {
    ...state,
    activeReview: setChangeDecision(state.activeReview, changeId, decision),
    lastError: null,
  };
}

export function applyReviewedChanges(state) {
  if (!state.activeReview) {
    return state;
  }

  const unresolved = state.activeReview.changes.find(
    (change) => change.type !== "unchanged" && change.decision === "pending",
  );
  if (unresolved) {
    return {
      ...state,
      lastError: "Please review all pending changes before applying.",
    };
  }

  const editorText = materializeReviewedText(state.activeReview);
  return {
    ...state,
    editorText,
    files: updateFileContent(state.files, state.currentFilePath, editorText),
    activeReview: null,
    lastError: null,
  };
}
