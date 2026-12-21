"use client";
import { timeAgo } from "@/lib/types";
import { useNotifications } from "./NotificationsProvider";

const ICON: Record<string, { bg: string; path: string }> = {
  course: { bg: "bg-teal-soft text-teal-dark", path: "M5 4h14v14H8l-3 3V4Z" },
  payment: { bg: "bg-amber-soft text-[#7A5200]", path: "m5 12 5 5L20 7" },
  live: { bg: "bg-coral-soft text-[#8A2D0B]", path: "M12 7v5l3 2M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" },
  quiz: { bg: "bg-violet-soft text-violet", path: "M7 3h7l4 4v14H7V3Zm7 0v4h4" },
  assignment: { bg: "bg-violet-soft text-violet", path: "M7 3h7l4 4v14H7V3Zm7 0v4h4" },
  progress: { bg: "bg-teal-soft text-teal-dark", path: "M4 19V9m6 10V5m6 14v-7" },
  general: { bg: "bg-line text-muted", path: "M12 8v5m0 3h.01M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z" },
};

/** The list of notifications. Used by the My progress panel and by the Notifications page. */
export default function NotificationList({ limit, deletable = false, onlyUnread = false }: { limit?: number; deletable?: boolean; onlyUnread?: boolean }) {
  const { items, markRead, remove } = useNotifications();
  const visible = onlyUnread ? items.filter((n) => !n.read) : items;
  const shown = limit ? visible.slice(0, limit) : visible;
  if (shown.length === 0) return <p className="py-6 text-sm text-muted">{onlyUnread ? "Everything is read." : "No notifications yet."}</p>;
  return (
    <ul className="divide-y divide-line">
      {shown.map((n) => {
        const icon = ICON[n.type] ?? ICON.general;
        return (
          <li key={n._id} className="flex items-start gap-3 py-3">
            <span className={`mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-full ${icon.bg}`}>
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d={icon.path} /></svg>
            </span>
            <button onClick={() => !n.read && markRead(n._id)} className="flex-1 text-left">
              <span className={`block text-sm ${n.read ? "" : "font-semibold"}`}>{n.title}</span>
              <span className="block text-sm text-muted">{n.message}</span>
              <span className="block text-xs text-muted">{timeAgo(n.createdAt)}</span>
            </button>
            {!n.read && <span className="mt-2 h-2 w-2 flex-none rounded-full bg-coral" aria-label="unread" />}
            {deletable && (
              <button onClick={() => remove(n._id)} className="text-xs font-semibold text-muted hover:text-coral">Delete</button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
