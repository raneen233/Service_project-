export const dynamic = "force-static";

const steps = [
  { title: "Browse the lessons", text: "The lesson list shows titles only. The content opens after you are enrolled in the course." },
  { title: "Ask a question", text: "On any lesson page you can post a question for the instructor." },
  { title: "Watch for answers", text: "The board keeps a request open (long polling). When an answer arrives, the server replies at once and the page shows it with no refresh." },
];

export default function LessonGuide() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <span className="inline-block rounded-full bg-teal-soft px-3 py-1 text-sm font-semibold text-teal-dark">
        Static page (SSG)
      </span>
      <h1 className="mt-4 font-heading text-4xl font-bold">How lessons and Q&amp;A work</h1>
      <ol className="mt-8 space-y-4">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4 rounded-3xl border border-line bg-white p-6">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-amber font-bold">{i + 1}</span>
            <div>
              <h2 className="font-heading text-xl font-semibold">{s.title}</h2>
              <p className="mt-1 text-muted">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <a href="/lesson-outline" className="mt-6 inline-block font-semibold text-teal-dark">See the lesson outline</a>
    </main>
  );
}