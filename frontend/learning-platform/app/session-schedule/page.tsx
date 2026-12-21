import { LIVE_SESSION_URL } from "@/lib/config";
import Link from "next/link";

export const revalidate = 60;

type Session = {
  _id: string;
  courseId: string;
  title: string;
  startsAt: string;
  meetingUrl: string;
};

async function getSessions(): Promise<Session[] | null> {
  try {
    const res = await fetch(`${LIVE_SESSION_URL}/sessions`, {
      next: { revalidate: 60 },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function SessionSchedule() {
  const sessions = await getSessions();
  const updated = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <span className="inline-block rounded-full bg-amber-soft px-3 py-1 text-sm font-semibold text-[#5C3D00]">
        Refreshed every 60 seconds (ISR)
      </span>
      <h1 className="mt-4 font-heading text-4xl font-bold">Upcoming live sessions</h1>
      <p className="mt-2 text-muted">Last updated {updated}</p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-white p-5">
        <div>
          <h2 className="font-heading text-xl font-semibold">Course chat</h2>
          <p className="text-muted">Every course has a chat room that is always open for its students.</p>
        </div>
        <Link href="/chat-room" className="rounded-xl bg-teal px-5 py-3 font-semibold text-white hover:bg-teal-dark">
          Open chat room
        </Link>
      </div>

      {sessions === null && (
        <div className="mt-8 rounded-3xl border border-line bg-white p-6 text-muted">
          The live session service is not reachable. Start it on port 3010 and refresh.
        </div>
      )}

      {sessions?.length === 0 && (
        <div className="mt-8 rounded-3xl border border-line bg-white p-6 text-muted">
          No sessions scheduled yet.
        </div>
      )}

      <ul className="mt-8 space-y-4">
        {sessions
          ?.sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt))
          .map((s) => {
            const d = new Date(s.startsAt);
            return (
              <li key={s._id} className="flex items-center gap-5 rounded-3xl border border-line bg-white p-5">
                <div className="flex h-16 w-16 flex-none flex-col items-center justify-center rounded-2xl bg-teal-soft text-teal-dark">
                  <span className="text-xs font-semibold uppercase">
                    {d.toLocaleString("en-US", { month: "short" })}
                  </span>
                  <span className="font-heading text-2xl font-bold leading-none">{d.getDate()}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-heading text-xl font-semibold">{s.title}</h2>
                  <p className="text-muted">
                    {d.toLocaleString("en-US", { weekday: "long", hour: "numeric", minute: "2-digit" })}
                  </p>
                </div>
                <Link
                  href={`/sessions/${s._id}`}
                  className="rounded-xl bg-teal px-5 py-3 font-semibold text-white hover:bg-teal-dark"
                >
                  Details
                </Link>
              </li>
            );
          })}
      </ul>
    </main>
  );
}