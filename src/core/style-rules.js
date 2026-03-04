export const DEFAULT_STYLE_RULES = {
  voice: "clear and grounded",
  audience: "general readers",
  rules: ["Use specific examples"],
  terminology: {},
};

export function normalizeStyleRules(rawRules = {}) {
  const rules = Array.isArray(rawRules.rules)
    ? rawRules.rules.filter((rule) => typeof rule === "string" && rule.trim() !== "")
    : [];

  const terminology =
    rawRules.terminology && typeof rawRules.terminology === "object"
      ? rawRules.terminology
      : {};

  return {
    voice:
      typeof rawRules.voice === "string" && rawRules.voice.trim() !== ""
        ? rawRules.voice.trim()
        : DEFAULT_STYLE_RULES.voice,
    audience:
      typeof rawRules.audience === "string" && rawRules.audience.trim() !== ""
        ? rawRules.audience.trim()
        : DEFAULT_STYLE_RULES.audience,
    rules: rules.length > 0 ? rules : [...DEFAULT_STYLE_RULES.rules],
    terminology,
  };
}

export function validateStyleRules(rawRules = {}) {
  const errors = [];

  if (typeof rawRules.voice !== "string" || rawRules.voice.trim() === "") {
    errors.push("voice is required");
  }

  if (typeof rawRules.audience !== "string" || rawRules.audience.trim() === "") {
    errors.push("audience is required");
  }

  if (!Array.isArray(rawRules.rules) || rawRules.rules.length === 0) {
    errors.push("rules must include at least one item");
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}

export function formatStyleSummary(styleRules) {
  const normalized = normalizeStyleRules(styleRules);
  const lines = [
    `Voice: ${normalized.voice}`,
    `Audience: ${normalized.audience}`,
    "Rules:",
    ...normalized.rules.map((rule) => `- ${rule}`),
  ];
  return lines.join("\n");
}
