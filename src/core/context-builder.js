export function createMemoryStore() {
  return [];
}

export function appendMemoryEvent(store, event) {
  const createdAt = event.createdAt || new Date().toISOString();
  store.push({
    projectId: event.projectId,
    role: event.role,
    content: event.content,
    createdAt,
  });
  return store;
}

export function buildRoleContext(store, { projectId, role, limit = 10 }) {
  return store
    .filter((event) => event.projectId === projectId && event.role === role)
    .slice(-limit);
}

export function listReadableMemory(store, { projectId, role }) {
  return buildRoleContext(store, { projectId, role }).map(
    (event) => `[${event.createdAt}] ${event.content}`,
  );
}

