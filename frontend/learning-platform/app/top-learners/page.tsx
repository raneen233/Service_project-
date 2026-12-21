// ISR (incremental static regeneration): built once, served as a static page, and rebuilt in
// the background at most every 60 seconds. The same numbers for every visitor, so no need to
// compute them on each request.
import LeaderboardList from "@/components/LeaderboardList";
import RenderBadge from "@/components/RenderBadge";
import { PROGRESS_URL } from "@/lib/config";
import type { LeaderboardRow } from "@/lib/types";

export const revalidate = 60;

export default async function TopLearners() {
  let rows: LeaderboardRow[] = [];
  let error = false;
  try {
    const res = await fetch(`${PROGRESS_URL}/progress/leaderboard?limit=20`);
    if (!res.ok) throw new Error(String(res.status));
    rows = await res.json();
  } catch {
    error = true;
  }
  const builtAt = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" });

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <RenderBadge method="ISR" note={`page built at ${builtAt}, refreshed every 60 s`} />
      <h1 className="mt-4 font-heading text-4xl font-bold">Top learners</h1>
      <p className="mt-2 text-muted">10 points per completed lesson, plus up to 50 per quiz or assignment.</p>
      {error && <p className="mt-6 rounded-xl bg-coral-soft px-4 py-3 text-sm text-[#8A2D0B]">The Progress service is not reachable. This page will try again within a minute.</p>}
      <section className="mt-6 rounded-3xl border border-line bg-white px-6 py-3">
        <LeaderboardList rows={rows} />
      </section>
    </main>
  );
}
