function permissionKey(input) {
  return `${input.projectId}::${input.role}::${input.permissionType}`;
}

export function createPermissionState() {
  return {
    entries: {},
  };
}

export function getPermissionDecision(state, input) {
  const key = permissionKey(input);
  const entry = state.entries[key] || { promptCount: 0, alwaysAllow: false };
  return {
    promptCount: entry.promptCount,
    alwaysAllow: entry.alwaysAllow,
  };
}

export function recordPermissionPromptShown(state, input) {
  const key = permissionKey(input);
  const entry = state.entries[key] || { promptCount: 0, alwaysAllow: false };
  return {
    ...state,
    entries: {
      ...state.entries,
      [key]: {
        ...entry,
        promptCount: entry.promptCount + 1,
      },
    },
  };
}

export function setAlwaysAllow(state, input) {
  const key = permissionKey(input);
  const entry = state.entries[key] || { promptCount: 0, alwaysAllow: false };
  return {
    ...state,
    entries: {
      ...state.entries,
      [key]: {
        ...entry,
        alwaysAllow: Boolean(input.value),
      },
    },
  };
}

