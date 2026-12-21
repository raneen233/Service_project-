// SSR: rendered on the server for every request. It reads the visitor's login cookie, so the
// curriculum and the "Enroll now / enrolled" box are specific to the person looking at it.
import Link from "next/link";
import { notFound } from "next/navigation";
import CategoryTag from "@/components/CategoryTag";
import RenderBadge from "@/components/RenderBadge";
import ReviewsPanel from "@/components/ReviewsPanel";
import StatsPanel from "@/components/StatsPanel";
import { getCourse, getLessons, getLiveStats, getReviewUpdates, isEnrolled } from "@/lib/api";
import { formatMoney } from "@/lib/courses";
import { getServerToken } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

export default async function CoursePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { token } = await getServerToken();

  const course = await getCourse(id);
  if (!course) notFound();

  const [{ lessons, needsLogin }, updates, stats, enrolled] = await Promise.all([
    getLessons(id, token),
    getReviewUpdates(id),
    getLiveStats(id),
    isEnrolled(id, token),
  ]);
  const initialUpdates = updates ?? {
    serverTime: new Date().toISOString(),
    summary: { average: 0, count: 0, distribution: {} },
    newReviews: [],
  };
  const initialStats = stats ?? { students: 0, average: 0, reviews: 0 };

  return (
    <main className="mx-auto max-w-6xl px-6 py-8">
      <p className="text-sm text-muted">
        <Link href="/" className="text-teal">Courses</Link> / {course.category} / {course.title}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <CategoryTag category={course.category} />
        <RenderBadge method="SSR" note="built on the server for every request" />
      </div>
      <h1 className="mt-3 font-heading text-4xl font-bold">{course.title}</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">{course.description}</p>
      <p className="mt-3 text-sm text-muted">
        {initialUpdates.summary.count > 0 ? (
          <><span className="text-amber">★</span> <b className="text-ink">{initialUpdates.summary.average.toFixed(1)}</b> ({initialUpdates.summary.count} reviews)</>
        ) : "No reviews yet"}{" "}
        · {course.lessons} lessons · Quizzes and assignments
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
        <div className="space-y-6">
          <section className="rounded-2xl border border-line bg-white p-6">
            <h2 className="font-heading text-2xl font-bold">Curriculum</h2>
            {needsLogin ? (
              <p className="mt-4 text-muted">
                <Link href={`/sign-in?next=/courses/${id}`} className="font-semibold text-teal">Sign in</Link> to see the lessons.
              </p>
            ) : lessons.length === 0 ? (
              <p className="mt-4 text-muted">No lessons have been added yet.</p>
            ) : (
              <ol className="mt-4 divide-y divide-line border-t border-line">
                {lessons.map((l) => (
                  <li key={l._id} className="flex items-center gap-3 py-3">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-soft text-sm font-bold text-teal-dark">{l.order}</span>
                    <Link href={`/lessons/${l._id}`} className="hover:text-teal">{l.title}</Link>
                  </li>
                ))}
              </ol>
            )}
          </section>
          <ReviewsPanel courseId={id} initial={initialUpdates} />
        </div>

        <aside className="space-y-6">
          <div className="rounded-2xl border border-line bg-white p-6">
            <p className="font-heading text-4xl font-bold">{formatMoney(course.price)}</p>
            {enrolled ? (
              <p className="mt-4 rounded-xl bg-teal-soft py-3 text-center font-semibold text-teal-dark">✓ You are enrolled</p>
            ) : (
              <Link href={`/checkout/${course._id}`} className="mt-4 block rounded-xl bg-teal py-3 text-center font-semibold text-white hover:bg-teal-dark">
                Enroll now
              </Link>
            )}
            <ul className="mt-4 space-y-2 text-sm text-muted">
              <li>✓ {course.lessons} lessons</li>
              <li>✓ Quizzes and assignments</li>
              <li>✓ Live sessions and course chat</li>
            </ul>
          </div>
          <StatsPanel courseId={id} initial={initialStats} />
        </aside>
      </div>
    </main>
  );
}
