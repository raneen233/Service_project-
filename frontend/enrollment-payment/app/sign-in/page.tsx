"use client";
// Temporary sign-in until the team has a login (Users & Auth) service:
// paste a test token made with enrollment-service/scripts/make-token.mjs.
// The token is kept in a cookie so the server (SSR pages) can read it too.
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { clearToken, getToken, saveToken } from "@/lib/client-auth";
import { decodeToken, TokenUser } from "@/lib/token";

function SignInForm() {
  const router = useRouter();
  const next = useSearchParams().get("next") ?? "/popular-courses";
  const [value, setValue] = useState("");
  const [current, setCurrent] = useState<TokenUser | null>(null);
  const [error, setError] = useState("");

  useEffect(() => setCurrent(decodeToken(getToken())), []);

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const token = value.trim();
    if (!decodeToken(token)) return setError("That is not a valid or unexpired token.");
    saveToken(token);
    // full reload so the header and server-rendered pages see the new cookie
    window.location.href = next.startsWith("/") ? next : "/popular-courses";
  }

  function onSignOut() {
    clearToken();
    setCurrent(null);
    router.refresh();
  }

  return (
    <main className="mx-auto max-w-2xl px-6 py-10">
      <h1 className="font-heading text-4xl font-bold">Sign in</h1>
      <p className="mt-3 text-muted">
        Test sign-in until the team&apos;s login service exists. Create a token in the{" "}
        <code className="rounded bg-white px-1.5 py-0.5 text-sm">enrollment-service</code> folder:
      </p>
      <pre className="mt-3 overflow-x-auto rounded-xl bg-ink p-4 text-sm text-white">node scripts/make-token.mjs student</pre>

      {current && (
        <div className="mt-6 flex items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5">
          <p className="text-sm">
            Signed in as <b>{current.role}</b> <span className="font-mono text-xs">{current.userId}</span>
          </p>
          <button onClick={onSignOut} className="rounded-xl border border-ink/70 px-4 py-2 text-sm font-semibold hover:bg-paper">
            Sign out
          </button>
        </div>
      )}

      <form onSubmit={onSubmit} className="mt-6 rounded-3xl border border-line bg-white p-6">
        <label className="text-sm font-semibold">
          Login token
          <textarea
            value={value}
            onChange={(e) => { setValue(e.target.value); setError(""); }}
            rows={4}
            placeholder="eyJhbGciOi..."
            className="mt-1.5 w-full rounded-xl border border-muted/50 px-4 py-3 font-mono text-xs"
          />
        </label>
        {error && <p className="mt-2 text-sm text-coral">{error}</p>}
        <button className="mt-4 w-full rounded-xl bg-teal py-3 font-semibold text-white hover:bg-teal-dark">Sign in</button>
      </form>
    </main>
  );
}

export default function SignIn() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  );
}
