// SSG (static site generation): plain text that never changes between visits, so it is
// built once at `next build` and served as a ready-made HTML file.
import RenderBadge from "@/components/RenderBadge";

export const dynamic = "force-static";

const types = [
  ["course", "A course event, for example you finished every lesson of a course."],
  ["payment", "A payment was confirmed and your enrollment is active."],
  ["live", "A live session is about to start."],
  ["quiz", "A quiz was graded and your score was saved."],
  ["assignment", "An assignment was graded or is due soon."],
  ["progress", "Your progress changed."],
];

export default function HowProgressWorks() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <RenderBadge method="SSG" note="built once at build time" />
      <h1 className="mt-4 font-heading text-4xl font-bold">How progress and notifications work</h1>

      <section className="mt-8 rounded-3xl border border-line bg-white p-6">
        <h2 className="font-heading text-2xl font-bold">Your progress</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-muted">
          <li>A lesson counts when you press “Mark as complete”. The percentage is completed lessons divided by the lessons of the course.</li>
          <li>Quiz and assignment scores are pulled from the Quiz and Assignment services when you press “Sync quiz scores”.</li>
          <li>Points on the leaderboard: 10 per completed lesson, plus up to 50 for each quiz or assignment (your score divided by the maximum).</li>
        </ul>
      </section>

      <section className="mt-6 rounded-3xl border border-line bg-white p-6">
        <h2 className="font-heading text-2xl font-bold">Live notifications</h2>
        <p className="mt-3 text-muted">
          The page opens one connection to the Notification service (Server-Sent Events). The server sends a message
          the moment something happens, so the bell and the list update without a refresh. If the connection drops,
          the browser reconnects by itself and the server re-sends what you missed.
        </p>
        <h3 className="mt-5 font-semibold">Notification types</h3>
        <dl className="mt-2 divide-y divide-line">
          {types.map(([t, d]) => (
            <div key={t} className="flex gap-4 py-2 text-sm">
              <dt className="w-24 font-mono text-teal">{t}</dt>
              <dd className="text-muted">{d}</dd>
            </div>
          ))}
        </dl>
      </section>
    </main>
  );
}
