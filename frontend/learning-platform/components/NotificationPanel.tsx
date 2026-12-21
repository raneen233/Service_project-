"use client";
import Link from "next/link";
import NotificationList from "./NotificationList";
import { useNotifications } from "./NotificationsProvider";

const LABEL = { live: "Live", connecting: "Connecting", offline: "Offline", "signed-out": "Signed out" } as const;
const DOT = { live: "bg-coral-soft text-coral", connecting: "bg-amber-soft text-[#7A5200]", offline: "bg-line text-muted", "signed-out": "bg-line text-muted" } as const;

/** The "Notifications" card of the My progress design. Updates itself from the SSE stream. */
export default function NotificationPanel() {
  const { status, unreadCount, markAllRead } = useNotifications();
  return (
    <aside className="h-fit rounded-3xl border border-line bg-white p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-xl font-bold">Notifications</h2>
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${DOT[status]}`}>
          <span aria-hidden>● </span>{LABEL[status]}
        </span>
      </div>
      <button onClick={markAllRead} disabled={unreadCount === 0}
        className="mt-3 text-sm font-semibold text-teal hover:text-teal-dark disabled:text-muted">
        Mark all as read{unreadCount > 0 ? ` (${unreadCount})` : ""}
      </button>
      <div className="mt-2 border-t border-line">
        <NotificationList limit={6} />
      </div>
      <Link href="/notifications" className="mt-2 inline-block text-sm font-semibold text-teal">See all</Link>
    </aside>
  );
}
