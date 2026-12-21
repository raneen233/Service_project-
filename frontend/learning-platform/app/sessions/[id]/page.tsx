import { LIVE_SESSION_URL } from "@/lib/config";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type Session = {
  _id: string;
  courseId: string;
  title: string;
  startsAt: string;
  meetingUrl: string;
};

async function getSession(id: string): Promise<Session | null> {
  try {
    const res = await fetch(`${LIVE_SESSION_URL}/sessions/${id}`, {
      cache: "no-store",
    });
    if (res.status === 404 || res.status === 400) return null;
    if (!res.ok) throw new Error("Service error");
    return res.json();
  } catch {
    throw new Error("The live session service is not reachable.");
  }
}

export default async function SessionDetails({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await getSession(id);
  if (!session) notFound();

  const d = new Date(session.startsAt);
  const minutesLeft = Math.round((d.getTime() - Date.now()) / 60000);
  const status =
    minutesLeft > 0
      ? `Starts in ${Math.floor(minutesLeft / 60)} h ${minutesLeft % 60} min`
      : "Already started";

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link href="/session-schedule" className="text-teal hover:text-teal-dark font-medium">
        ← Back to schedule
      </Link>

      <div className="mt-6 rounded-3xl border border-line bg-white p-8">
        <span className="inline-block rounded-full bg-coral-soft px-3 py-1 text-sm font-semibold text-[#8A2D0B]">
          Server-rendered on every request (SSR)
        </span>
        <h1 className="mt-4 font-heading text-4xl font-bold">{session.title}</h1>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-paper p-4">
            <dt className="text-sm text-muted">When</dt>
            <dd className="mt-1 font-semibold">
              {d.toLocaleString("en-US", {
                weekday: "long", month: "long", day: "numeric",
                hour: "numeric", minute: "2-digit",
              })}
            </dd>
          </div>
          <div className="rounded-2xl bg-paper p-4">
            <dt className="text-sm text-muted">Status</dt>
            <dd className="mt-1 font-semibold">{status}</dd>
          </div>
          <div className="rounded-2xl bg-paper p-4">
            <dt className="text-sm text-muted">Course</dt>
            <dd className="mt-1 font-semibold">{session.courseId}</dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap gap-3">
          <a
            href={session.meetingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-xl bg-teal px-6 py-3 font-semibold text-white hover:bg-teal-dark"
          >
            Join meeting
          </a>
          <Link
            href="/chat-room"
            className="rounded-xl border border-ink px-6 py-3 font-semibold hover:bg-paper"
          >
            Open chat room
          </Link>
        </div>
      </div>
    </main>
  );
}