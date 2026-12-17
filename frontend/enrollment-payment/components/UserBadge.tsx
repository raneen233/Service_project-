"use client";
// Shows who is logged in, in the header. It is a client component on purpose:
// reading the cookie on the server here would force every page to render on each
// request, which would break the SSG and ISR pages.
import Link from "next/link";
import { useEffect, useState } from "react";
import { getToken } from "@/lib/client-auth";
import { decodeToken, TokenUser } from "@/lib/token";

export default function UserBadge() {
  const [user, setUser] = useState<TokenUser | null>(null);
  useEffect(() => setUser(decodeToken(getToken())), []);

  if (!user) {
    return (
      <Link href="/sign-in" className="rounded-xl border border-ink/70 px-4 py-2 text-sm font-semibold hover:bg-white">
        Sign in
      </Link>
    );
  }
  return (
    <Link href="/sign-in" title={`${user.role} ${user.userId}`} className="flex items-center gap-2">
      <span className="hidden text-sm text-muted sm:inline">{user.role}</span>
      <span className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-soft font-bold text-teal-dark">
        {user.role === "instructor" ? "I" : "S"}
      </span>
    </Link>
  );
}
