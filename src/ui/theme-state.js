const DEFAULT_STATE = {
  mode: "system",
  systemPreference: "light",
  customBackground: "#fbfcff",
  lastError: null,
};

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function parseHexColor(hex) {
  const value = String(hex || "").trim().replace(/^#/, "");
  if (!/^[\da-fA-F]{6}$/.test(value)) {
    return null;
  }
  return {
    r: Number.parseInt(value.slice(0, 2), 16),
    g: Number.parseInt(value.slice(2, 4), 16),
    b: Number.parseInt(value.slice(4, 6), 16),
  };
}

function toLinearColor(channel) {
  const normalized = channel / 255;
  return normalized <= 0.03928
    ? normalized / 12.92
    : ((normalized + 0.055) / 1.055) ** 2.4;
}

function luminance(rgb) {
  return 0.2126 * toLinearColor(rgb.r) + 0.7152 * toLinearColor(rgb.g) + 0.0722 * toLinearColor(rgb.b);
}

function contrastRatio(rgbA, rgbB) {
  const left = luminance(rgbA);
  const right = luminance(rgbB);
  const [bright, dark] = left > right ? [left, right] : [right, left];
  return (bright + 0.05) / (dark + 0.05);
}

function pickTextColor(backgroundRgb) {
  return luminance(backgroundRgb) > 0.42 ? "#101216" : "#f9fbff";
}

function normalizeMode(mode) {
  if (mode === "light" || mode === "dark" || mode === "custom" || mode === "system") {
    return mode;
  }
  return "system";
}

export function createThemeState(input = {}) {
  return {
    mode: normalizeMode(input.mode || DEFAULT_STATE.mode),
    systemPreference: input.systemPreference === "dark" ? "dark" : "light",
    customBackground: input.customBackground || DEFAULT_STATE.customBackground,
    lastError: null,
  };
}

export function setThemeMode(state, mode) {
  return {
    ...state,
    mode: normalizeMode(mode),
    lastError: null,
  };
}

export function setSystemPreference(state, preference) {
  return {
    ...state,
    systemPreference: preference === "dark" ? "dark" : "light",
  };
}

export function setCustomBackground(state, color) {
  const parsed = parseHexColor(color);
  if (!parsed) {
    return {
      ...state,
      lastError: "Custom background must be a 6-digit hex color.",
    };
  }

  const textColor = pickTextColor(parsed);
  const targetText = textColor === "#f9fbff" ? { r: 249, g: 251, b: 255 } : { r: 16, g: 18, b: 22 };
  const ratio = clamp(contrastRatio(parsed, targetText), 1, 21);

  if (ratio < 4.5) {
    return {
      ...state,
      lastError: "Custom background needs stronger contrast for readable writing.",
    };
  }

  return {
    ...state,
    customBackground: `#${String(color).replace(/^#/, "").toLowerCase()}`,
    lastError: null,
  };
}

export function getResolvedTheme(state) {
  if (state.mode === "system") {
    return { mode: state.systemPreference };
  }
  if (state.mode === "custom") {
    const parsed = parseHexColor(state.customBackground);
    const preferredText = parsed ? pickTextColor(parsed) : "#101216";
    return { mode: "custom", background: state.customBackground, text: preferredText };
  }
  return { mode: state.mode };
}

export function toThemeCssVars(state) {
  const resolved = getResolvedTheme(state);
  if (resolved.mode === "dark") {
    return {
      "--bg": "#171b24",
      "--surface": "#1e2430",
      "--surface-muted": "#232a38",
      "--text": "#edf0f7",
      "--muted": "#9ca8c4",
      "--line": "#313b50",
      "--editor-background": "#1f2633",
    };
  }

  if (resolved.mode === "custom") {
    return {
      "--bg": resolved.background,
      "--surface": "color-mix(in srgb, var(--bg) 85%, #ffffff)",
      "--surface-muted": "color-mix(in srgb, var(--bg) 72%, #ffffff)",
      "--text": resolved.text,
      "--muted": "color-mix(in srgb, var(--text) 72%, #7f8ca6)",
      "--line": "color-mix(in srgb, var(--text) 18%, transparent)",
      "--editor-background": "color-mix(in srgb, var(--bg) 86%, #ffffff)",
    };
  }

  return {
    "--bg": "#f4f5f7",
    "--surface": "#ffffff",
    "--surface-muted": "#f8f9fb",
    "--text": "#161925",
    "--muted": "#5d6477",
    "--line": "#d8dce5",
    "--editor-background": "#fbfcff",
  };
}
