"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getToken } from "@/lib/client-auth";
import { PUBLIC_PROGRESS_URL } from "@/lib/config";

/** Asks the Progress service to pull quiz and assignment scores from the teammates' services. */
export default function SyncButton() {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function sync() {
    setState("busy");
    try {
      const res = await fetch(`${PUBLIC_PROGRESS_URL}/progress/me/sync`, {
        method: "POST", headers: { Authorization: `Bearer ${getToken()}` },
      });
      if (!res.ok) throw new Error(String(res.status));
      const d = await res.json();
      setMsg(d.synced ? `${d.synced} new score${d.synced > 1 ? "s" : ""} added` : "Already up to date");
      setState("done");
      router.refresh(); // re-runs the SSR page
    } catch {
      setMsg("Could not reach the Progress service");
      setState("error");
    }
  }

  return (
    <span className="inline-flex items-center gap-3">
      <button onClick={sync} disabled={state === "busy"}
        className="rounded-xl border border-ink/70 px-4 py-2 text-sm font-semibold hover:bg-paper disabled:opacity-60">
        {state === "busy" ? "Syncing…" : "Sync quiz scores"}
      </button>
      {msg && <span className={`text-sm ${state === "error" ? "text-coral" : "text-muted"}`}>{msg}</span>}
    </span>
  );
}
