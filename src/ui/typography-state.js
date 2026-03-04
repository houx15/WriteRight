const DEFAULTS = {
  fontSize: 19,
  lineHeight: 1.74,
  paragraphSpacing: 1,
};

function clampNumber(value, min, max, fallback) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, parsed));
}

export function createTypographyState(input = {}) {
  return {
    fontSize: clampNumber(input.fontSize, 14, 24, DEFAULTS.fontSize),
    lineHeight: clampNumber(input.lineHeight, 1.3, 2.2, DEFAULTS.lineHeight),
    paragraphSpacing: clampNumber(input.paragraphSpacing, 0.6, 2, DEFAULTS.paragraphSpacing),
  };
}

export function setFontSize(state, value) {
  return { ...state, fontSize: clampNumber(value, 14, 24, state.fontSize) };
}

export function setLineHeight(state, value) {
  return { ...state, lineHeight: clampNumber(value, 1.3, 2.2, state.lineHeight) };
}

export function setParagraphSpacing(state, value) {
  return { ...state, paragraphSpacing: clampNumber(value, 0.6, 2, state.paragraphSpacing) };
}

export function toTypographyCssVars(state) {
  return {
    "--editor-font-size": `${state.fontSize}px`,
    "--editor-line-height": String(Number(state.lineHeight.toFixed(2))),
    "--paragraph-spacing": `${Number(state.paragraphSpacing.toFixed(2))}em`,
  };
}

