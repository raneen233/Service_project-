export const dynamic = "force-static";

const rules = [
  { title: "Be respectful", text: "Treat everyone in the room kindly. No insults or harassment." },
  { title: "Stay on topic", text: "Keep messages about the course and the live session." },
  { title: "No spam", text: "Don't repeat messages, post ads, or paste long unrelated links." },
  { title: "Protect privacy", text: "Never share passwords, tokens or personal details." },
  { title: "Ask clearly", text: "Write full questions so the instructor and others can help quickly." },
];

export default function ChatGuidelines() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <span className="inline-block rounded-full bg-teal-soft px-3 py-1 text-sm font-semibold text-teal-dark">
        Static page (SSG)
      </span>
      <h1 className="mt-4 font-heading text-4xl font-bold">Chat guidelines</h1>
      <p className="mt-3 text-lg text-muted">
        A few simple rules keep the live chat friendly and useful for everyone.
      </p>

      <ol className="mt-8 space-y-4">
        {rules.map((r, i) => (
          <li key={r.title} className="flex gap-4 rounded-3xl border border-line bg-white p-6">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-amber font-bold">
              {i + 1}
            </span>
            <div>
              <h2 className="font-heading text-xl font-semibold">{r.title}</h2>
              <p className="mt-1 text-muted">{r.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </main>
  );
}