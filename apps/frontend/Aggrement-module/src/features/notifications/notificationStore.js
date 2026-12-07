const STORAGE_KEY = "agreement-mock:notifications";

export const NOTIFICATION_CHANGED_EVENT = "agreement:notifications-changed";

function readAll() {
  if (typeof window === "undefined" || !window.localStorage) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function writeAll(items) {
  if (typeof window === "undefined" || !window.localStorage) return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  window.dispatchEvent(new CustomEvent(NOTIFICATION_CHANGED_EVENT));
}

export function listNotifications(tenantId) {
  return readAll()
    .filter((n) => n.tenantId === tenantId)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
}

export function addNotification(entry) {
  const items = readAll();
  items.unshift({
    id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    read: false,
    createdAt: new Date().toISOString(),
    ...entry,
  });
  writeAll(items.slice(0, 100));
}

/** Replace session-scanned inbox items (draft / expiring / terminated reminders). */
export function replaceInboxNotifications(tenantId, entries) {
  const kept = readAll().filter((n) => !(n.tenantId === tenantId && n.type === "inbox"));
  const stamped = (entries || []).map((entry) => ({
    id: `ntf-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    read: false,
    createdAt: new Date().toISOString(),
    ...entry,
    tenantId,
    type: "inbox",
  }));
  writeAll([...stamped, ...kept].slice(0, 100));
}

export function markNotificationRead(id) {
  const items = readAll().map((n) => (n.id === id ? { ...n, read: true } : n));
  writeAll(items);
}

export function markAllNotificationsRead(tenantId) {
  const items = readAll().map((n) =>
    n.tenantId === tenantId ? { ...n, read: true } : n,
  );
  writeAll(items);
}

export function unreadCount(tenantId) {
  return listNotifications(tenantId).filter((n) => !n.read).length;
}