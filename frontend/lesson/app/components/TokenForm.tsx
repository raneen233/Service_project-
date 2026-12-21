"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function TokenForm({ message }: { message?: string }) {
  const router = useRouter();
  const [token, setToken] = useState("");

  function save(e: React.FormEvent) {
    e.preventDefault();
    document.cookie = `lp_token=${encodeURIComponent(token.trim())}; path=/; max-age=86400; SameSite=Lax`;    router.refresh();
  }

  return (
    <form onSubmit={save} className="mx-auto mt-16 w-full max-w-md rounded-3xl border border-line bg-white p-8">
      <h1 className="font-heading text-3xl font-bold">Sign in with a token</h1>
      <p className="mt-2 text-muted">Paste your access token to see the lessons.</p>
      <label htmlFor="token" className="mt-6 block text-sm font-semibold">Access token</label>
      <input
        id="token"
        type="password"
        value={token}
        onChange={(e) => setToken(e.target.value)}
        className="mt-1 h-12 w-full rounded-xl border border-[#8A8576] px-4"
      />
      {message && <p role="alert" className="mt-3 text-sm font-medium text-coral">{message}</p>}
      <button
        type="submit"
        disabled={!token}
        className="mt-6 h-12 w-full rounded-xl bg-teal font-semibold text-white hover:bg-teal-dark disabled:opacity-50"
      >
        Continue
      </button>
    </form>
  );
}