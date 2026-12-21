"use client";
// One SSE connection for the whole app. The server pushes events, nobody polls:
//   ready         -> first event, carries the unread count
//   notification  -> a new notification (also replayed after a reconnect, using Last-Event-ID)
//   unread        -> the unread count changed (read / read-all / delete, maybe from another tab)
//   ping          -> heartbeat every 25 s
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { getToken } from "@/lib/client-auth";
import { PUBLIC_NOTIFICATION_URL } from "@/lib/config";
import type { AppNotification } from "@/lib/types";

type Status = "signed-out" | "connecting" | "live" | "offline";
type Ctx = {
  items: AppNotification[];
  unreadCount: number;
  status: Status;
  toast: AppNotification | null;
  markRead: (id: string) => Promise<void>;
  markAllRead: () => Promise<void>;
  remove: (id: string) => Promise<void>;
};

const NotificationsContext = createContext<Ctx | null>(null);
export const useNotifications = () => {
  const c = useContext(NotificationsContext);
  if (!c) throw new Error("useNotifications needs <NotificationsProvider>");
  return c;
};

export default function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<AppNotification[]>([]);
  const [unreadCount, setUnread] = useState(0);
  const [status, setStatus] = useState<Status>("connecting");
  const [toast, setToast] = useState<AppNotification | null>(null);
  const tokenRef = useRef<string | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const api = useCallback(async (path: string, method: string) => {
    const res = await fetch(`${PUBLIC_NOTIFICATION_URL}${path}`, {
      method,
      headers: { Authorization: `Bearer ${tokenRef.current}` },
    });
    if (!res.ok) throw new Error(`${res.status}`);
  }, []);

  useEffect(() => {
    const token = getToken();
    tokenRef.current = token;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the cookie is only readable in the browser
    if (!token) { setStatus("signed-out"); return; }

    // first page of notifications (the stream only carries what happens from now on)
    fetch(`${PUBLIC_NOTIFICATION_URL}/notifications/me`, { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) { setItems(d.items); setUnread(d.unreadCount); } })
      .catch(() => {});

    const es = new EventSource(`${PUBLIC_NOTIFICATION_URL}/notifications/stream?token=${encodeURIComponent(token)}`);
    es.onopen = () => setStatus("live");
    es.onerror = () => setStatus(es.readyState === EventSource.CLOSED ? "offline" : "connecting"); // the browser reconnects by itself

    es.addEventListener("ready", (e) => setUnread(JSON.parse((e as MessageEvent).data).unreadCount));
    es.addEventListener("unread", (e) => setUnread(JSON.parse((e as MessageEvent).data).unreadCount));
    es.addEventListener("notification", (e) => {
      const { notification, unreadCount, replay } = JSON.parse((e as MessageEvent).data) as {
        notification: AppNotification; unreadCount: number; replay?: boolean;
      };
      setItems((prev) => (prev.some((n) => n._id === notification._id) ? prev : [notification, ...prev].slice(0, 50)));
      setUnread(unreadCount);
      if (!replay) {
        setToast(notification);
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), 5000);
      }
    });
    return () => { es.close(); clearTimeout(toastTimer.current); };
  }, []);

  const markRead = useCallback(async (id: string) => {
    setItems((p) => p.map((n) => (n._id === id ? { ...n, read: true } : n)));
    await api(`/notifications/${id}/read`, "PATCH").catch(() => {});
  }, [api]);
  const markAllRead = useCallback(async () => {
    setItems((p) => p.map((n) => ({ ...n, read: true })));
    await api(`/notifications/me/read-all`, "PATCH").catch(() => {});
  }, [api]);
  const remove = useCallback(async (id: string) => {
    setItems((p) => p.filter((n) => n._id !== id));
    await api(`/notifications/${id}`, "DELETE").catch(() => {});
  }, [api]);

  return (
    <NotificationsContext.Provider value={{ items, unreadCount, status, toast, markRead, markAllRead, remove }}>
      {children}
      {toast && (
        <div role="status" className="fixed bottom-6 right-6 z-50 max-w-sm rounded-2xl border border-line bg-white p-4 shadow-lg">
          <p className="text-xs font-semibold uppercase tracking-wide text-teal">New notification</p>
          <p className="mt-1 font-semibold">{toast.title}</p>
          <p className="text-sm text-muted">{toast.message}</p>
        </div>
      )}
    </NotificationsContext.Provider>
  );
}
