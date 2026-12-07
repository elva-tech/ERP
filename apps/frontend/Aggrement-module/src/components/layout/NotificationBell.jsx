import { useEffect, useRef, useState } from "react";
import { Bell } from "lucide-react";
import { formatDate } from "../../lib/formatters.js";
import { useSession } from "../../features/auth/sessionContext.js";
import {
  getNotifications,
  readAllNotifications,
  readNotification,
} from "../../features/notifications/notificationService.js";
import { NOTIFICATION_CHANGED_EVENT } from "../../features/notifications/notificationStore.js";

export function NotificationBell() {
  const { session, activeTenantId } = useSession();
  const tenantId = activeTenantId || session?.tenant?.id || "";
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const panelRef = useRef(null);

  async function reload() {
    if (!tenantId) return;
    const res = await getNotifications(tenantId);
    setItems(res.items || []);
    setUnread(res.unreadCount || 0);
  }

  useEffect(() => {
    reload();
    function onChange() {
      reload();
    }
    window.addEventListener(NOTIFICATION_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(NOTIFICATION_CHANGED_EVENT, onChange);
  }, [tenantId]);

  useEffect(() => {
    function onDocClick(e) {
      if (panelRef.current && !panelRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("pointerdown", onDocClick);
    return () => document.removeEventListener("pointerdown", onDocClick);
  }, [open]);

  async function handleOpen() {
    setOpen((v) => !v);
    if (!open) reload();
  }

  async function handleItemClick(item) {
    await readNotification(item.id);
    reload();
    if (item.href) {
      window.location.hash = item.href.replace(/^#/, "");
    }
    setOpen(false);
  }

  async function handleMarkAll() {
    await readAllNotifications(tenantId);
    reload();
  }

  return (
    <div className="relative" ref={panelRef}>
      <button
        type="button"
        aria-label="Notifications"
        aria-expanded={open}
        onClick={handleOpen}
        className="relative grid size-8.5 place-items-center rounded-full text-ink hover:bg-slate-100"
      >
        <Bell size={18} strokeWidth={2} aria-hidden="true" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 grid min-w-4 place-items-center rounded-full bg-brand px-1 text-[9px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-80 overflow-hidden rounded-xl border border-line bg-surface shadow-lg">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <p className="text-[12px] font-bold text-ink">Notifications</p>
            {unread > 0 && (
              <button
                type="button"
                onClick={handleMarkAll}
                className="text-[11px] font-semibold text-navy hover:underline"
              >
                Mark all read
              </button>
            )}
          </div>
          <ul className="max-h-72 overflow-y-auto">
            {items.length === 0 && (
              <li className="px-3 py-6 text-center text-[12px] text-muted">No notifications</li>
            )}
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => handleItemClick(item)}
                  className={`w-full border-b border-line/60 px-3 py-2.5 text-left hover:bg-slate-50 ${
                    item.read ? "opacity-70" : "bg-sky-50/40"
                  }`}
                >
                  <p className="text-[12px] font-semibold text-ink">{item.title}</p>
                  <p className="mt-0.5 text-[11px] leading-4 text-muted">{item.message}</p>
                  <p className="mt-1 text-[10px] text-muted">{formatDate(item.createdAt)}</p>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}