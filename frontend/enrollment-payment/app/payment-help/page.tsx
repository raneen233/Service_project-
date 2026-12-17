// SSG (static site generation): built once at build time. The content never changes,
// so no service is called and every visitor gets the same ready-made page.
import Link from "next/link";
import RenderBadge from "@/components/RenderBadge";

export const dynamic = "force-static";

const steps = [
  { title: "Choose a course", text: "Open the course catalog and click “Enroll now”." },
  { title: "Review your order", text: "The Payment service creates an order with the course price. The price never comes from your browser." },
  { title: "Pay", text: "Pick a payment method and confirm with the payment provider." },
  { title: "Enrollment activated", text: "The moment the payment succeeds, the Payment service notifies the Enrollment service by webhook. Lessons, quizzes and chat open right away." },
];

const methods = [
  { name: "Bank card", text: "Visa and Mastercard." },
  { name: "Mobile wallet", text: "Pay from your phone." },
  { name: "Pay code", text: "Get a code and pay at a nearby outlet." },
];

const faq = [
  { q: "Do I need to refresh the checkout page?", a: "No. The enrollment is activated automatically as soon as the payment is confirmed." },
  { q: "What if my payment is declined?", a: "Nothing is charged and you are not enrolled. You can start a new order from the course." },
  { q: "Can I be charged twice for the same course?", a: "No. Clicking “Enroll” twice reuses the same pending order, and a confirmed payment can't be paid again." },
  { q: "Is this a real payment?", a: "No. This is a university project: the payment provider is simulated and no money is taken." },
];

export default function PaymentHelp() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-10">
      <RenderBadge method="SSG" note="built once at build time" />
      <h1 className="mt-4 font-heading text-4xl font-bold">How payment and enrollment work</h1>
      <p className="mt-3 text-lg text-muted">From “Enroll now” to your first lesson in four steps.</p>

      <ol className="mt-8 grid gap-4 sm:grid-cols-2">
        {steps.map((s, i) => (
          <li key={s.title} className="flex gap-4 rounded-3xl border border-line bg-white p-6">
            <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-teal font-bold text-white">{i + 1}</span>
            <div>
              <h2 className="font-heading text-lg font-bold">{s.title}</h2>
              <p className="mt-1 text-muted">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>

      <section className="mt-10 rounded-3xl border border-line bg-white p-6">
        <h2 className="font-heading text-2xl font-bold">Behind the scenes: the webhook</h2>
        <p className="mt-2 text-muted">
          A webhook is a message one server sends to another the moment something happens. Nobody has to keep asking
          “is it paid yet?”.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3 text-sm font-semibold">
          <span className="rounded-xl bg-teal-soft px-4 py-2 text-teal-dark">Payment service :3006</span>
          <span className="text-muted">— signed POST /enrollments/webhooks/payment →</span>
          <span className="rounded-xl bg-violet-soft px-4 py-2 text-violet">Enrollment service :3005</span>
        </div>
        <p className="mt-4 text-sm text-muted">
          Each webhook carries a signature made with a secret only the two services know, so a fake “payment succeeded”
          message is rejected. Each event also has an ID, so a repeated message never enrolls anyone twice.
        </p>
      </section>

      <section className="mt-10">
        <h2 className="font-heading text-2xl font-bold">Payment methods</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {methods.map((m) => (
            <div key={m.name} className="rounded-2xl border border-line bg-white p-5">
              <p className="font-semibold">{m.name}</p>
              <p className="mt-1 text-sm text-muted">{m.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-10">
        <h2 className="font-heading text-2xl font-bold">Questions</h2>
        <div className="mt-4 space-y-3">
          {faq.map((f) => (
            <details key={f.q} className="rounded-2xl border border-line bg-white p-5">
              <summary className="cursor-pointer font-semibold">{f.q}</summary>
              <p className="mt-2 text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <Link href="/popular-courses" className="mt-10 inline-block rounded-xl bg-teal px-5 py-3 font-semibold text-white hover:bg-teal-dark">
        Browse courses
      </Link>
    </main>
  );
}
