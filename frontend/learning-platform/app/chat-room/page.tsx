"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { io, Socket } from "socket.io-client";
import { getToken } from "@/lib/client-auth";
import { useCourses } from "@/lib/course-lookup";
import { DIRECT_CHAT_URL, GATEWAY_ROOT, PUBLIC_API_URL, PUBLIC_ENROLLMENT_URL } from "@/lib/config";
import { decodeToken } from "@/lib/token";

type Msg = { _id: string; courseId: string; userId: string; text: string; createdAt: string };
type Status = "idle" | "connecting" | "connected";

// By default chat goes through the API Gateway (HTTP on /api, WebSocket on the gateway root).
const CHAT_HTTP = DIRECT_CHAT_URL ?? PUBLIC_API_URL;
const CHAT_SOCKET = DIRECT_CHAT_URL ?? GATEWAY_ROOT;

function userIdFromToken(token: string): string | null {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(payload)).userId ?? null;
  } catch {
    return null;
  }
}

export default function ChatRoom() {
  const [token, setToken] = useState("");
  const [courseId, setCourseId] = useState("");
  const courses = useCourses();
  // rooms this user may open (asked to the Enrollment service): "all" for instructors/admins,
  // enrolled course ids for students, null while loading
  const [allowed, setAllowed] = useState<string[] | "all" | null>(null);
  const canJoin = (id: string) => allowed === "all" || (Array.isArray(allowed) && allowed.includes(id));
  // every course is listed; rooms of courses the student is not enrolled in are shown locked
  const allCourses = Object.values(courses);
  const courseList = allCourses.filter((c) => canJoin(c._id));
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [me, setMe] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // the platform has one login: the token comes from the shared cookie
    const saved = getToken();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the cookie is only readable in the browser
    if (saved) setToken(saved);
    return () => {
      socketRef.current?.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!token) return;
    let alive = true;
    (async () => {
      const role = decodeToken(token)?.role;
      if (role === "instructor" || role === "admin") {
        if (alive) setAllowed("all");
        return;
      }
      try {
        const res = await fetch(`${PUBLIC_ENROLLMENT_URL}/enrollments/me`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store",
        });
        if (!res.ok) throw new Error();
        const mine: { courseId: string; status: string }[] = await res.json();
        if (alive) setAllowed(mine.filter((e) => e.status === "active").map((e) => e.courseId));
      } catch {
        if (alive) { setAllowed([]); setError("Could not load your courses. Is the enrollment service running?"); }
      }
    })();
    return () => { alive = false; };
  }, [token]);

  useEffect(() => {
    // "Open chat room" on a session page opens that course's room (?course=<id>)
    const wanted = new URLSearchParams(window.location.search).get("course");
    if (!courseId && wanted && courseList.some((c) => c._id === wanted)) return setCourseId(wanted);
    if (!courseId && courseList.length > 0) setCourseId(courseList[0]._id);
  }, [courseId, courseList]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  async function connect(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const cleanToken = token.trim();
    const userId = userIdFromToken(cleanToken);
    if (!userId) return setError("That token is not a valid JWT with a userId.");
    setStatus("connecting");

    try {
      const res = await fetch(
        `${CHAT_HTTP}/messages?courseId=${encodeURIComponent(courseId)}&limit=50`,
        { headers: { Authorization: `Bearer ${cleanToken}` } },
      );
      if (!res.ok) {
        setStatus("idle");
        if (res.status === 403) return setError("Only students enrolled in this course can open its chat.");
        return setError(`Could not load history (status ${res.status}).`);
      }
      const history: Msg[] = await res.json();
      setMessages(
        history.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt)),
      );
    } catch {
      setStatus("idle");
      return setError("The chat service is unreachable. Is it running?");
    }

    setMe(userId);

    const socket = io(CHAT_SOCKET, { auth: { token: cleanToken } });
    socketRef.current = socket;

    socket.on("connect", () => {
      socket.emit("joinRoom", { courseId }, () => setStatus("connected"));
    });
    socket.on("newMessage", (m: Msg) => {
      setMessages((prev) => (prev.some((x) => x._id === m._id) ? prev : [...prev, m]));
    });
    socket.on("exception", (d: { message?: string }) => {
      setError(d?.message ?? "Something went wrong.");
      setStatus("idle");
      socket.disconnect();
    });
    socket.on("error", (d: { message?: string }) => {
      setError(d?.message ?? "Unauthorized");
      setStatus("idle");
    });
    socket.on("connect_error", () => {
      setError("Cannot reach the chat service.");
      setStatus("idle");
    });
    socket.on("disconnect", () => setStatus("idle"));
  }

  function send(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t || status !== "connected") return;
    socketRef.current?.emit("sendMessage", { courseId, text: t });
    setText("");
  }

  function leave() {
    socketRef.current?.disconnect();
    setMessages([]);
    setStatus("idle");
  }

  if (status !== "connected") {
    return (
      <main className="fixed inset-x-0 bottom-0 top-16 flex items-center justify-center bg-paper px-6">
        <form onSubmit={connect} className="w-full max-w-md rounded-3xl border border-line bg-white p-8">
          <span className="inline-block rounded-full bg-coral-soft px-3 py-1 text-sm font-semibold text-[#8A2D0B]">
            Live, over WebSockets
          </span>
          <h1 className="mt-4 font-heading text-3xl font-bold">Join the chat room</h1>
          <p className="mt-2 text-muted">Pick a course room. You join with your platform account.</p>

          <label className="mt-6 block text-sm font-semibold" htmlFor="course">Course</label>
          <select
            id="course"
            value={courseId}
            onChange={(e) => setCourseId(e.target.value)}
            className="mt-1 h-12 w-full rounded-xl border border-[#8A8576] bg-white px-4"
          >
            {allCourses.map((c) => (
              <option key={c._id} value={c._id} disabled={!canJoin(c._id)}>
                {canJoin(c._id) ? c.title : `🔒 ${c.title} (not enrolled)`}
              </option>
            ))}
          </select>
          <p className="mt-2 text-xs text-muted">
            Only rooms of courses you are enrolled in are open. Checked with the Enrollment service.
          </p>

          {token && Array.isArray(allowed) && allowed.length === 0 && (
            <p className="mt-4 text-sm text-muted">
              You are not enrolled in any course yet.{" "}
              <Link href="/popular-courses" className="font-semibold text-teal">Browse courses</Link> to join a course room.
            </p>
          )}

          {!token && (
            <p className="mt-4 text-sm text-muted">
              <Link href="/sign-in?next=/chat-room" className="font-semibold text-teal">Sign in</Link> to join a course room.
            </p>
          )}

          {error && <p role="alert" className="mt-4 text-sm font-medium text-coral">{error}</p>}

          <button
            type="submit"
            disabled={status === "connecting" || !token || !courseId}
            className="mt-6 h-12 w-full rounded-xl bg-teal font-semibold text-white hover:bg-teal-dark disabled:opacity-50"
          >
            {status === "connecting" ? "Connecting…" : "Join room"}
          </button>
        </form>
      </main>
    );
  }

  return (
    <main className="fixed inset-x-0 bottom-0 top-16 flex flex-col bg-paper">
      <div className="flex h-16 flex-none items-center gap-3 border-b border-line bg-white px-6">
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-heading text-xl font-semibold">{courses[courseId]?.title ?? "Course room"}</h1>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-coral-soft px-3 py-1 text-sm font-semibold text-[#8A2D0B]">
          <span className="h-2 w-2 rounded-full bg-coral" /> Live
        </span>
        <button onClick={leave} className="h-10 rounded-xl border border-ink px-4 font-semibold hover:bg-paper">
          Leave
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="mx-auto flex max-w-3xl flex-col gap-3">
          {messages.length === 0 && (
            <p className="py-10 text-center text-muted">No messages yet. Say hello!</p>
          )}
          {messages.map((m) => {
            const mine = m.userId === me;
            return (
              <div key={m._id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div
                  className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                    mine ? "bg-teal text-white" : "border border-line bg-white"
                  }`}
                >
                  {!mine && <div className="text-xs font-semibold text-teal-dark">{m.userId}</div>}
                  <div className="whitespace-pre-wrap break-words">{m.text}</div>
                  <div className={`mt-1 text-xs ${mine ? "text-white/80" : "text-muted"}`}>
                    {new Date(m.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                  </div>
                </div>
              </div>
            );
          })}
          <div ref={bottomRef} />
        </div>
      </div>

      <form onSubmit={send} className="flex-none border-t border-line bg-white px-6 py-4">
        <div className="mx-auto flex max-w-3xl gap-3">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Write a message"
            aria-label="Message"
            className="h-12 flex-1 rounded-xl border border-[#8A8576] px-4"
          />
          <button type="submit" className="h-12 rounded-xl bg-teal px-6 font-semibold text-white hover:bg-teal-dark">
            Send
          </button>
        </div>
      </form>
    </main>
  );
}