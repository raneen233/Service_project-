import Link from "next/link";
import { cookies } from "next/headers";
import { LESSON_URL } from "@/lib/config";
import TokenForm from "@/components/lesson/TokenForm";

export const dynamic = "force-dynamic";

type Lesson = { _id: string; courseId: string; title: string; order: number };

export default async function Lessons({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string }>;
}) {
  const { courseId = "c1" } = await searchParams;
  const raw = (await cookies()).get("lp_token")?.value;
  const token = raw ? decodeURIComponent(raw) : undefined;  if (!token) return <TokenForm />;

  let lessons: Lesson[] = [];
  try {
    const res = await fetch(
      `${LESSON_URL}/lessons?courseId=${encodeURIComponent(courseId)}`,
      { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" },
    );
    if (res.status === 401) return <TokenForm message="That token is invalid or expired." />;
    if (!res.ok) throw new Error();
    lessons = await res.json();
  } catch {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <div className="rounded-3xl border border-line bg-white p-6 text-muted">
          The lesson service is not reachable. Start it on port 3003 and refresh.
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <span className="inline-block rounded-full bg-coral-soft px-3 py-1 text-sm font-semibold text-[#8A2D0B]">
        Server-rendered (SSR)
      </span>
      <h1 className="mt-4 font-heading text-4xl font-bold">Lessons for course {courseId}</h1>

      {lessons.length === 0 && (
        <div className="mt-8 rounded-3xl border border-line bg-white p-6 text-muted">
          No lessons in this course yet.
        </div>
      )}

      <ul className="mt-8 space-y-3">
        {lessons.map((l) => (
          <li key={l._id}>
            <Link
              href={`/lessons/${l._id}`}
              className="flex items-center gap-4 rounded-3xl border border-line bg-white p-5 hover:border-teal"
            >
              <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-teal-soft font-bold text-teal-dark">
                {l.order}
              </span>
              <span className="flex-1 font-heading text-xl font-semibold">{l.title}</span>
              <span className="font-semibold text-teal">Open</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}