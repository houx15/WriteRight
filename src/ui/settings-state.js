const ROLE_KEYS = ["writer", "reviewer", "grammar"];

export function createSettingsState(input = {}) {
  return {
    providers: { ...(input.providers || {}) },
    roleModels: {
      writer: input.roleModels?.writer || "openai:gpt-5",
      reviewer: input.roleModels?.reviewer || "anthropic:claude-opus-4",
      grammar: input.roleModels?.grammar || "gemini:2.5-pro",
    },
    connectionStatus: {},
  };
}

export function setProviderConfig(state, providerId, config) {
  return {
    ...state,
    providers: {
      ...state.providers,
      [providerId]: {
        ...(state.providers[providerId] || {}),
        ...config,
      },
    },
  };
}

export function setRoleModel(state, role, model) {
  if (!ROLE_KEYS.includes(role)) {
    return state;
  }
  return {
    ...state,
    roleModels: {
      ...state.roleModels,
      [role]: model,
    },
  };
}

export function setConnectionStatus(state, role, result) {
  return {
    ...state,
    connectionStatus: {
      ...state.connectionStatus,
      [role]: result,
    },
  };
}

