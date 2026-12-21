import { LIVE_SESSION_URL } from "@/lib/config";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { TOKEN_COOKIE } from "@/lib/config";
import { getCourse } from "@/lib/api";

export const dynamic = "force-dynamic";

type Session = {
  _id: string;
  courseId: string;
  title: string;
  startsAt: string;
  meetingUrl?: string; // only sent to instructors and enrolled students
  locked?: boolean;
};

async function getToken() {
  const raw = (await cookies()).get(TOKEN_COOKIE)?.value;
  return raw ? decodeURIComponent(raw) : undefined;
}

async function getSession(id: string): Promise<Session | null> {
  try {
    // Send the login token (if any): the service only includes the meeting link for
    // students enrolled in the course (it asks the Enrollment service)
    const token = await getToken();
    const res = await fetch(`${LIVE_SESSION_URL}/sessions/${id}`, {
      cache: "no-store",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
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
  const signedIn = !!(await getToken());
  const course = await getCourse(session.courseId).catch(() => null);
  const courseName = course?.title ?? "this course";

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
            <dd className="mt-1 font-semibold">{course?.title ?? session.courseId}</dd>
          </div>
          {/* The result of the Live sessions service asking the Enrollment service */}
          <div className={`rounded-2xl p-4 ${session.meetingUrl ? "bg-teal-soft" : "bg-coral-soft"}`}>
            <dt className="text-sm text-muted">Meeting access</dt>
            <dd className="mt-1 font-semibold">
              {session.meetingUrl
                ? "✓ Enrolled: meeting link unlocked"
                : signedIn ? `🔒 Not enrolled in ${courseName}` : "🔒 Sign in to check your enrollment"}
            </dd>
            <p className="mt-1 text-xs text-muted">Checked with the Enrollment service</p>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap gap-3">
          {session.meetingUrl ? (
            <a
              href={session.meetingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-xl bg-teal px-6 py-3 font-semibold text-white hover:bg-teal-dark"
            >
              Join meeting
            </a>
          ) : (
            <Link
              href={`/checkout/${session.courseId}`}
              className="rounded-xl bg-teal px-6 py-3 font-semibold text-white hover:bg-teal-dark"
            >
              Enroll to get the meeting link
            </Link>
          )}
          <Link
            href={`/chat-room?course=${session.courseId}`}
            className="rounded-xl border border-ink px-6 py-3 font-semibold hover:bg-paper"
          >
            Open chat room
          </Link>
        </div>
      </div>
    </main>
  );
}