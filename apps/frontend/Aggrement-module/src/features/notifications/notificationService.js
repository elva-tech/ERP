import { isMockMode } from "../../lib/env.js";
import {
  addNotification,
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  unreadCount,
} from "./notificationStore.js";

export async function getNotifications(tenantId) {
  if (!isMockMode()) {
    return { items: [], unreadCount: 0 };
  }
  await delay(30);
  return {
    items: listNotifications(tenantId),
    unreadCount: unreadCount(tenantId),
  };
}

export async function readNotification(id) {
  if (!isMockMode()) return;
  markNotificationRead(id);
}

export async function readAllNotifications(tenantId) {
  if (!isMockMode()) return;
  markAllNotificationsRead(tenantId);
}

export function pushAgreementNotification({ tenantId, type, title, message, href = "" }) {
  if (!isMockMode()) return;
  addNotification({ tenantId, type, title, message, href });
}

function delay(ms) {
  return new Promise((r) => setTimeout(r, ms));
}