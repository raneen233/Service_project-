import Link from "next/link";
import { cookies } from "next/headers";
import { ENROLLMENT_URL, LESSON_URL } from "@/lib/config";
import { courseFrom, getCourseMap } from "@/lib/api";
import { decodeToken } from "@/lib/token";
import TokenForm from "@/components/lesson/TokenForm";

export const dynamic = "force-dynamic";

type Lesson = { _id: string; courseId: string; title: string; order: number };
type Group = { courseId: string; title: string; lessons: Lesson[] };

class Unauthorized extends Error {}

async function lessonsOf(courseId: string, token: string): Promise<Lesson[]> {
  const res = await fetch(`${LESSON_URL}/lessons?courseId=${encodeURIComponent(courseId)}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (res.status === 401) throw new Unauthorized();
  if (!res.ok) throw new Error();
  return res.json();
}

/** Courses whose lessons to show: ?courseId=, or the student's active enrollments, or every course for instructors. */
async function courseIdsFor(token: string, courseId: string | undefined, allCourseIds: string[]): Promise<string[]> {
  if (courseId) return [courseId];
  if (decodeToken(token)?.role === "instructor") return allCourseIds;
  const res = await fetch(`${ENROLLMENT_URL}/enrollments/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (res.status === 401) throw new Unauthorized();
  if (!res.ok) throw new Error();
  const list: { courseId: string; status: string }[] = await res.json();
  return [...new Set(list.filter((e) => e.status === "active").map((e) => e.courseId))];
}

export default async function Lessons({
  searchParams,
}: {
  searchParams: Promise<{ courseId?: string }>;
}) {
  const { courseId } = await searchParams;
  const raw = (await cookies()).get("lp_token")?.value;
  const token = raw ? decodeURIComponent(raw) : undefined;
  if (!token) return <TokenForm />;

  const courses = await getCourseMap();
  let groups: Group[] = [];
  try {
    const ids = await courseIdsFor(token, courseId, Object.keys(courses));
    groups = await Promise.all(
      ids.map(async (id) => ({ courseId: id, title: courseFrom(courses, id).title, lessons: await lessonsOf(id, token) })),
    );
  } catch (e) {
    if (e instanceof Unauthorized) return <TokenForm message="That token is invalid or expired." />;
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
      <h1 className="mt-4 font-heading text-4xl font-bold">
        {courseId ? `Lessons: ${groups[0]?.title ?? "course"}` : "My lessons"}
      </h1>

      {groups.length === 0 && (
        <div className="mt-8 rounded-3xl border border-line bg-white p-6 text-muted">
          You are not enrolled in any course yet.{" "}
          <Link href="/popular-courses" className="font-semibold text-teal">Browse courses</Link>
        </div>
      )}

      {groups.map((g) => (
        <section key={g.courseId} className="mt-8">
          {!courseId && (
            <h2 className="font-heading text-2xl font-semibold">
              <Link href={`/courses/${g.courseId}`} className="hover:text-teal">{g.title}</Link>
            </h2>
          )}
          {g.lessons.length === 0 && (
            <div className="mt-4 rounded-3xl border border-line bg-white p-6 text-muted">
              No lessons in this course yet.
            </div>
          )}
          <ul className="mt-4 space-y-3">
            {g.lessons.map((l) => (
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
        </section>
      ))}
    </main>
  );
}
