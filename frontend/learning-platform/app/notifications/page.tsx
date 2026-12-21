"use client";
// CSR (client-side rendering): the server sends an empty shell. The browser then loads the
// notifications with the student's token and keeps them live through SSE.
import Link from "next/link";
import { useState } from "react";
import NotificationList from "@/components/NotificationList";
import { useNotifications } from "@/components/NotificationsProvider";
import RenderBadge from "@/components/RenderBadge";

export default function NotificationsPage() {
  const { status, unreadCount, markAllRead } = useNotifications();
  const [onlyUnread, setOnlyUnread] = useState(false);

  if (status === "signed-out") {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <RenderBadge method="CSR" note="built in the browser" />
        <h1 className="mt-4 font-heading text-4xl font-bold">Notifications</h1>
        <p className="mt-4 text-muted">Sign in to see your notifications.</p>
        <Link href="/sign-in?next=/notifications" className="mt-4 inline-block rounded-xl bg-teal px-5 py-3 font-semibold text-white">Sign in</Link>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <RenderBadge method="CSR" note="built in the browser, live through SSE" />
      <div className="mt-4 flex items-end justify-between">
        <h1 className="font-heading text-4xl font-bold">Notifications</h1>
        <span className="text-sm text-muted">{status === "live" ? "● Live" : status} · {unreadCount} unread</span>
      </div>
      <div className="mt-4 flex gap-4 text-sm font-semibold">
        <button onClick={markAllRead} className="text-teal hover:text-teal-dark">Mark all as read</button>
        <label className="flex items-center gap-2 font-normal text-muted">
          <input type="checkbox" checked={onlyUnread} onChange={(e) => setOnlyUnread(e.target.checked)} /> Unread only
        </label>
      </div>
      <section className="mt-4 rounded-3xl border border-line bg-white px-6 py-2">
        <NotificationList deletable onlyUnread={onlyUnread} />
      </section>
    </main>
  );
}
