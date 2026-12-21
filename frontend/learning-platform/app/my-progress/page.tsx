// SSR (server-side rendering): built on the server on every request with the signed-in
// student's own numbers. The notification card is a client component fed by SSE.
import Link from "next/link";
import LeaderboardList from "@/components/LeaderboardList";
import NotificationPanel from "@/components/NotificationPanel";
import RenderBadge from "@/components/RenderBadge";
import SyncButton from "@/components/SyncButton";
import { PROGRESS_URL } from "@/lib/config";
import { courseFrom, getCourseMap } from "@/lib/api";
import { getServerToken } from "@/lib/server-auth";
import type { CourseProgress, LeaderboardRow } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function MyProgress() {
  const { token, user } = await getServerToken();
  const courseNames = await getCourseMap();
  const courseTitle = (id: string) => courseFrom(courseNames, id).title;
  const renderedAt = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" });

  if (!token || !user) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <RenderBadge method="SSR" note="built on the server for each request" />
        <h1 className="mt-4 font-heading text-4xl font-bold">My progress</h1>
        <div className="mt-6 rounded-3xl border border-line bg-white p-8">
          <p className="text-muted">Sign in to see your lessons, scores and notifications.</p>
          <Link href="/sign-in?next=/my-progress" className="mt-5 inline-block rounded-xl bg-teal px-5 py-3 font-semibold text-white hover:bg-teal-dark">Sign in</Link>
        </div>
      </main>
    );
  }

  let courses: CourseProgress[] = [];
  let top: LeaderboardRow[] = [];
  let error = "";
  try {
    const res = await fetch(`${PROGRESS_URL}/progress/me`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
    if (res.status === 403) error = "Progress is only tracked for student accounts.";
    else if (!res.ok) throw new Error(String(res.status));
    else courses = await res.json();
  } catch {
    error = "The Progress service is not reachable. Start it and reload.";
  }
  try {
    // data cache of 60 s inside the dynamic page, same refresh time as the ISR page
    const r = await fetch(`${PROGRESS_URL}/progress/leaderboard?limit=3`, { next: { revalidate: 60 } });
    if (r.ok) top = await r.json();
  } catch { /* the card just stays empty */ }

  const done = courses.reduce((s, c) => s + c.completedCount, 0);
  const total = courses.reduce((s, c) => s + c.totalLessons, 0);
  const pct = total ? Math.round((done / total) * 100) : 0;
  const next = courses.filter((c) => c.percentage < 100).sort((a, b) => b.percentage - a.percentage)[0];
  const scores = courses.flatMap((c) => c.scores.map((s) => ({ ...s, courseId: c.courseId })))
    .sort((a, b) => +new Date(b.date) - +new Date(a.date));
  const R = 52, C = 2 * Math.PI * R;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <RenderBadge method="SSR" note={`built on the server at ${renderedAt}`} />
      <h1 className="mt-4 font-heading text-4xl font-bold">My progress</h1>
      {error && <p className="mt-6 rounded-xl bg-coral-soft px-4 py-3 text-sm text-[#8A2D0B]">{error}</p>}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <section className="flex flex-wrap items-center gap-6 rounded-3xl border border-line bg-white p-6">
            <svg viewBox="0 0 120 120" className="h-32 w-32 flex-none" role="img" aria-label={`${pct}% complete`}>
              <circle cx="60" cy="60" r={R} fill="none" stroke="#E5DFD3" strokeWidth="12" />
              <circle cx="60" cy="60" r={R} fill="none" stroke="#0B6E6E" strokeWidth="12" strokeLinecap="round"
                strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} transform="rotate(-90 60 60)" />
              <text x="60" y="68" textAnchor="middle" className="fill-ink font-heading text-2xl font-bold">{pct}%</text>
            </svg>
            <div className="flex-1">
              <h2 className="font-heading text-xl font-bold">{courses.length ? "Great work" : "Welcome"}</h2>
              <p className="mt-1 text-muted">
                {courses.length
                  ? <>You have finished {done} of {total} lessons across your {courses.length} course{courses.length > 1 ? "s" : ""}.
                      {next && <> Keep going: {courseTitle(next.courseId)} is the next one to pick up.</>}</>
                  : "Complete a lesson and your progress shows up here."}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Link href={next ? `/my-progress#${next.courseId}` : "/my-progress"} className="rounded-xl bg-teal px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-dark">Continue learning</Link>
                <SyncButton />
              </div>
            </div>
          </section>

          <section className="rounded-3xl border border-line bg-white p-6">
            <h2 className="font-heading text-xl font-bold">Your courses</h2>
            {courses.length === 0 && <p className="mt-3 text-sm text-muted">No progress yet.</p>}
            <ul className="mt-3 divide-y divide-line">
              {courses.map((c) => (
                <li key={c.courseId} id={c.courseId} className="py-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold">{courseTitle(c.courseId)}</span>
                    {c.percentage === 100
                      ? <span className="rounded-full bg-amber-soft px-3 py-0.5 text-xs font-semibold text-[#7A5200]">Completed</span>
                      : <span className="font-semibold text-teal">{c.completedCount} of {c.totalLessons} lessons</span>}
                  </div>
                  <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={c.percentage} aria-valuemin={0} aria-valuemax={100}>
                    <div className={`h-full rounded-full ${c.percentage === 100 ? "bg-amber" : "bg-teal"}`} style={{ width: `${c.percentage}%` }} />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-3xl border border-line bg-white p-6">
              <h2 className="font-heading text-xl font-bold">Quiz scores</h2>
              {scores.length === 0 ? <p className="mt-3 text-sm text-muted">No scores yet. Use “Sync quiz scores”.</p> : (
                <ul className="mt-3 divide-y divide-line">
                  {scores.slice(0, 6).map((s) => (
                    <li key={`${s.type}${s.refId}`} className="flex justify-between py-2.5 text-sm">
                      <span>{s.type === "quiz" ? "Quiz" : "Assignment"} · {courseTitle(s.courseId)}</span>
                      <b>{s.score} / {s.maxScore}</b>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="rounded-3xl border border-line bg-white p-6">
              <h2 className="font-heading text-xl font-bold">Top learners</h2>
              <p className="text-xs text-muted">Updated every 60 seconds</p>
              <LeaderboardList rows={top} me={user.userId} />
              <Link href="/top-learners" className="text-sm font-semibold text-teal">Full leaderboard</Link>
            </section>
          </div>
        </div>
        <NotificationPanel />
      </div>
    </main>
  );
}
