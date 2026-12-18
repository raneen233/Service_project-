// ISR (incremental static regeneration): built once like a static page, then rebuilt
// on the server at most every 60 seconds, so the enrollment numbers stay fresh without
// asking the Enrollment service on every visit.
import Link from "next/link";
import CategoryTag from "@/components/CategoryTag";
import CourseArt from "@/components/CourseArt";
import RenderBadge from "@/components/RenderBadge";
import { ENROLLMENT_URL } from "@/lib/config";
import { COURSES, courseById } from "@/lib/courses";

export const revalidate = 60;

type Stat = { courseId: string; students: number };

async function getStats(): Promise<Stat[] | null> {
  try {
    const res = await fetch(`${ENROLLMENT_URL}/enrollments/stats`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

export default async function PopularCourses() {
  const stats = await getStats();
  const generatedAt = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" });

  const counts = new Map((stats ?? []).map((s) => [s.courseId, s.students]));
  // Known courses, plus any course that has students but is not in the temporary list
  const ids = [...new Set([...COURSES.map((c) => c.id), ...counts.keys()])];
  const courses = ids
    .map((id) => ({ course: courseById(id), students: counts.get(id) ?? 0 }))
    .sort((a, b) => b.students - a.students);
  const total = [...counts.values()].reduce((a, b) => a + b, 0);

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <RenderBadge method="ISR" note="rebuilt on the server every 60 seconds" />
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-heading text-4xl font-bold">Course catalog</h1>
          <p className="mt-2 text-sm text-muted">
            Most popular first · refreshed every 60 seconds · last updated {generatedAt}
          </p>
        </div>
        <p className="rounded-2xl border border-line bg-white px-5 py-3 text-sm">
          <span className="font-heading text-2xl font-bold">{stats ? total : "–"}</span>
          <span className="ml-2 text-muted">active enrollments</span>
        </p>
      </div>

      {!stats && (
        <p className="mt-6 rounded-xl bg-coral-soft px-4 py-3 text-sm text-[#8A2D0B]">
          The Enrollment service could not be reached when this page was built. Numbers will appear at the next rebuild.
        </p>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {courses.map(({ course, students }) => (
          <article key={course.id} className="overflow-hidden rounded-2xl border border-line bg-white">
            <CourseArt course={course} />
            <div className="p-5">
              <CategoryTag category={course.category} />
              <h2 className="mt-3 font-heading text-xl font-bold">{course.title}</h2>
              <p className="mt-1 text-sm text-muted">
                {course.lessons > 0 ? `${course.lessons} lessons · ` : ""}
                <span className="font-semibold text-ink">{stats ? students : "–"}</span> {students === 1 ? "student" : "students"} enrolled
              </p>
              <Link
                href={`/checkout/${course.id}`}
                className="mt-4 block rounded-xl bg-teal py-2.5 text-center font-semibold text-white hover:bg-teal-dark"
              >
                Enroll now
              </Link>
            </div>
          </article>
        ))}
      </div>
      <p className="mt-8 text-xs text-muted">
        Course names are a temporary list until the Course service exists. Prices come from the Payment service at checkout.
      </p>
    </main>
  );
}
