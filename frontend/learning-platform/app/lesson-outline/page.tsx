import { RenderBadge } from "@/components/RenderBadge";
import { getCourses } from "@/lib/api";
import { LESSON_URL } from "@/lib/config";

export const revalidate = 60;

type Item = { _id: string; courseId: string; title: string };

async function getOutline(): Promise<Item[] | null> {
  try {
    const res = await fetch(`${LESSON_URL}/lessons/outline`, { next: { revalidate: 60 } });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export default async function LessonOutline() {
  const [lessons, courses] = await Promise.all([getOutline(), getCourses()]);
  const names = new Map((courses ?? []).map((c) => [c._id, c.title]));
  const ids = [...new Set((lessons ?? []).map((l) => l.courseId))];
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <RenderBadge method="ISR" note="rebuilt on the server every 60 seconds" />
      <h1 className="mt-4 font-heading text-4xl font-bold">Lesson outline</h1>
      {!lessons && <p className="mt-6 text-muted">The lesson service is unavailable.</p>}
      {ids.map((id) => (
        <section key={id} className="mt-6 rounded-3xl border border-line bg-white p-6">
          <h2 className="font-heading text-xl font-semibold">{names.get(id) ?? "Course"}</h2>
          <ol className="mt-2 list-decimal pl-5">
            {lessons!.filter((l) => l.courseId === id).map((l) => <li key={l._id}>{l.title}</li>)}
          </ol>
        </section>
      ))}
    </main>
  );
}
