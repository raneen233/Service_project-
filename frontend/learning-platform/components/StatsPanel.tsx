"use client";
// CSR + SHORT POLLING: asks the Course service for fresh numbers every 5 seconds.
import { useEffect, useRef, useState } from "react";
import type { LiveStats } from "@/lib/api";
import { PUBLIC_API_URL } from "@/lib/config";

export default function StatsPanel({ courseId, initial }: { courseId: string; initial: LiveStats }) {
  const [stats, setStats] = useState(initial);
  const [secs, setSecs] = useState(0);
  const lastUpdate = useRef(0);

  useEffect(() => {
    lastUpdate.current = Date.now();
    let stopped = false;
    async function poll() {
      try {
        const res = await fetch(`${PUBLIC_API_URL}/courses/${courseId}/live-stats`, { cache: "no-store" });
        if (res.ok && !stopped) {
          setStats(await res.json());
          lastUpdate.current = Date.now();
        }
      } catch {
        /* the next poll will try again */
      }
    }
    const poller = setInterval(poll, 5000);
    const clock = setInterval(() => setSecs(Math.round((Date.now() - lastUpdate.current) / 1000)), 1000);
    return () => { stopped = true; clearInterval(poller); clearInterval(clock); };
  }, [courseId]);

  return (
    <div className="rounded-2xl border border-line bg-white p-6">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-lg font-bold">Live course stats</h2>
        <span className="text-sm font-semibold text-coral">● Live</span>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl bg-paper p-4">
          <p className="font-heading text-3xl font-bold">{stats.students}</p>
          <p className="text-sm text-muted">students enrolled</p>
        </div>
        <div className="rounded-xl bg-paper p-4">
          <p className="font-heading text-3xl font-bold">{stats.reviews > 0 ? stats.average.toFixed(1) : "–"}</p>
          <p className="text-sm text-muted">average rating</p>
        </div>
      </div>
      <p className="mt-4 text-xs text-muted">
        Updated {secs} second{secs === 1 ? "" : "s"} ago. The page asks the server for fresh numbers every 5 seconds.
      </p>
    </div>
  );
}
