import { formatStyleSummary, normalizeStyleRules } from "./style-rules.js";

export function buildAgentContext(input) {
  const styleRules = normalizeStyleRules(input.styleRules);
  const selectedText =
    typeof input.selectedText === "string" && input.selectedText.trim() !== ""
      ? input.selectedText
      : "(no active selection)";

  const request =
    typeof input.request === "string" && input.request.trim() !== ""
      ? input.request.trim()
      : "Improve this text while preserving intent.";

  const systemPrompt = [
    "You are WriteRight, an editing partner for long-form writing projects.",
    "Always follow style constraints exactly.",
    formatStyleSummary(styleRules),
  ].join("\n\n");

  const userPrompt = [
    `Project: ${input.projectName || "Untitled Project"}`,
    `Current file: ${input.currentFilePath || "(unknown)"}`,
    `Request: ${request}`,
    "Selected text:",
    selectedText,
    "Full file context:",
    input.currentText || "",
  ].join("\n");

  return { systemPrompt, userPrompt };
}
