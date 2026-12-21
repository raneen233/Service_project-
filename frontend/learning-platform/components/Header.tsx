"use client";
// The one header of the platform: the menu from the design, the notification bell and the signed-in user.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { getToken } from "@/lib/client-auth";
import { decodeToken, TokenUser } from "@/lib/token";
import { useNotifications } from "./NotificationsProvider";

const links = [
  { href: "/", label: "Courses", match: ["/courses", "/popular-courses", "/how-courses-work"] },
  { href: "/lessons", label: "Lessons", match: ["/lessons", "/lesson-guide", "/lesson-outline"] },
  { href: "/quizzes", label: "Quizzes", match: ["/quizzes", "/assignments", "/quiz-guide"] },
  { href: "/session-schedule", label: "Live and chat", match: ["/session-schedule", "/sessions", "/chat-room", "/chat-guidelines"] },
  { href: "/my-enrollments", label: "My enrollments", match: ["/my-enrollments", "/checkout", "/payments", "/payment-help"] },
  { href: "/my-progress", label: "My progress", match: ["/my-progress", "/notifications", "/top-learners", "/how-progress-works"] },
];

function isActive(path: string, l: (typeof links)[number]) {
  if (l.href === "/" && path === "/") return true;
  return l.match.some((m) => path === m || path.startsWith(m + "/"));
}

// Client component on purpose: reading the cookie on the server here would make every
// page dynamic and break the SSG and ISR pages.
export default function Header() {
  const path = usePathname();
  const { unreadCount, status } = useNotifications();
  const [user, setUser] = useState<TokenUser | null>(null);
  // The cookie only exists in the browser, so it can only be read after mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setUser(decodeToken(getToken())), []);

  return (
    <header className="h-16 border-b border-line bg-white">
      <div className="mx-auto flex h-full max-w-6xl items-center gap-8 px-6">
        <Link href="/" className="flex items-center gap-2 font-heading text-xl font-bold">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal text-white">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
              <path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3Zm-6 9.2V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-3.8l-6 3.3-6-3.3Z" />
            </svg>
          </span>
          Learning Platform
        </Link>
        <nav className="flex flex-1 gap-6 text-[15px] font-medium">
          {links.map((l) => (
            <Link key={l.href} href={l.href}
              className={`border-b-2 py-5 hover:text-teal ${isActive(path, l) ? "border-teal text-teal" : "border-transparent"}`}>
              {l.label}
            </Link>
          ))}
        </nav>
        <Link href="/notifications" aria-label={`Notifications, ${unreadCount} unread`}
          className="relative flex h-10 w-10 items-center justify-center rounded-full border border-line hover:bg-paper">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden>
            <path d="M6 9a6 6 0 1 1 12 0c0 5 2 6 2 6H4s2-1 2-6Zm4 9a2 2 0 0 0 4 0" />
          </svg>
          {unreadCount > 0 && (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-coral px-1 text-xs font-bold text-white">
              {unreadCount}
            </span>
          )}
          <span className="sr-only">{status}</span>
        </Link>
        {user ? (
          <Link href="/sign-in" title={`${user.name ?? user.userId} (${user.role})`} className="flex items-center gap-2">
            <span className="hidden text-sm text-muted sm:inline">{user.name ?? user.role}</span>
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-soft font-bold text-teal-dark">
              {user.name?.[0]?.toUpperCase() ?? (user.role === "instructor" ? "I" : "S")}
            </span>
          </Link>
        ) : (
          <Link href="/sign-in" className="rounded-xl border border-ink/70 px-4 py-2 text-sm font-semibold hover:bg-white">Sign in</Link>
        )}
      </div>
    </header>
  );
}
