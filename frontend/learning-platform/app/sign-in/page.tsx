"use client";
// The ONE sign-in page of the platform. It sets the lp_token cookie that every page reads.
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { clearToken, getToken, saveToken } from "@/lib/client-auth";
import { PUBLIC_API_URL } from "@/lib/config";
import { decodeToken, TokenUser } from "@/lib/token";

function safeNext(next: string) {
  return next.startsWith("/") && !next.startsWith("//") ? next : "/"; // only pages of this site
}

function SignInForm() {
  const next = safeNext(useSearchParams().get("next") ?? "/");
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [current, setCurrent] = useState<TokenUser | null>(null);
  const [error, setError] = useState("");

  // The cookie only exists in the browser, so it can only be read after mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setCurrent(decodeToken(getToken())), []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const body = mode === "login" ? { email: form.email, password: form.password } : { ...form, role: "student" };
    const res = await fetch(`${PUBLIC_API_URL}/auth/${mode}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return setError(Array.isArray(data.message) ? data.message.join(", ") : data.message ?? "Something went wrong");
    saveToken(data.accessToken);
    window.location.href = next; // full reload so server pages see the cookie
  }

  const field = (key: "name" | "email" | "password", label: string, type = "text") => (
    <label className="mt-4 block text-sm font-semibold">
      {label}
      <input type={type} value={form[key]} onChange={(e) => setForm({ ...form, [key]: e.target.value })}
        className="mt-1.5 w-full rounded-xl border border-muted/50 px-4 py-3 font-normal" />
    </label>
  );

  return (
    <main className="mx-auto max-w-md px-6 py-10">
      <h1 className="font-heading text-4xl font-bold">{mode === "login" ? "Sign in" : "Create account"}</h1>
      {current && (
        <div className="mt-6 flex items-center justify-between rounded-2xl border border-line bg-white p-4 text-sm">
          <span>Signed in as <b>{current.name ?? current.role}</b></span>
          <span className="flex gap-4">
            {next !== "/" && <a href={next} className="font-semibold text-teal">Continue</a>}
            <button onClick={() => { clearToken(); window.location.reload(); }} className="font-semibold text-coral">Sign out</button>
          </span>
        </div>
      )}
      <form onSubmit={onSubmit} className="mt-6 rounded-3xl border border-line bg-white p-6">
        {mode === "register" && field("name", "Full name")}
        {field("email", "Email", "email")}
        {field("password", "Password", "password")}
        {error && <p className="mt-3 text-sm text-coral">{error}</p>}
        <button className="mt-5 w-full rounded-xl bg-teal py-3 font-semibold text-white hover:bg-teal-dark">
          {mode === "login" ? "Sign in" : "Create account"}
        </button>
        <button type="button" onClick={() => setMode(mode === "login" ? "register" : "login")}
          className="mt-3 w-full text-sm font-semibold text-teal">
          {mode === "login" ? "New here? Create an account" : "Already have an account? Sign in"}
        </button>
      </form>
    </main>
  );
}

export default function SignIn() {
  return <Suspense><SignInForm /></Suspense>;
}
