export function createLayoutState() {
  return {
    leftPaneCollapsed: false,
    rightPaneCollapsed: false,
    toolbarHidden: false,
    markdownViewEnabled: false,
  };
}

export function toggleLeftPane(state) {
  return { ...state, leftPaneCollapsed: !state.leftPaneCollapsed };
}

export function toggleRightPane(state) {
  return { ...state, rightPaneCollapsed: !state.rightPaneCollapsed };
}

export function toggleToolbar(state) {
  return { ...state, toolbarHidden: !state.toolbarHidden };
}

export function toggleMarkdownView(state) {
  return { ...state, markdownViewEnabled: !state.markdownViewEnabled };
}

