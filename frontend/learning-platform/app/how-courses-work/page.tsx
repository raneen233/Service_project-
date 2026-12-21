// SSG: no data fetching and no cookies, so Next.js builds this page once, at build time,
// and serves the same HTML to everyone.
import Link from "next/link";
import RenderBadge from "@/components/RenderBadge";

export const dynamic = "force-static";

const pages = [
  { route: "/", method: "ISR", note: "rebuilt every 60 seconds", why: "The catalog changes slowly, so it is built once and refreshed in the background." },
  { route: "/", method: "CSR", note: "in the browser", why: "The category chips and search filter the list instantly, with no server call." },
  { route: "/courses/[id]", method: "SSR", note: "on every request", why: "The curriculum and the enrolled box depend on who is signed in." },
  { route: "/courses/[id]", method: "CSR", note: "short polling", why: "Reviews and stats ask the server for changes every 5 seconds." },
  { route: "/how-courses-work", method: "SSG", note: "built once", why: "The content never changes." },
] as const;

export default function HowCoursesWork() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <RenderBadge method="SSG" note="built once, when the app is built" />
      <h1 className="mt-4 font-heading text-4xl font-bold">How courses work</h1>
      <p className="mt-3 text-lg text-muted">
        A short guide to the course catalog, ratings and live numbers on this platform.
      </p>

      <section className="mt-8 rounded-2xl border border-line bg-white p-6">
        <h2 className="font-heading text-2xl font-bold">The catalog</h2>
        <p className="mt-2 text-muted">
          Every course has a category, a number of lessons and a price. The list is refreshed every 60 seconds,
          so a new course appears within a minute without anyone rebuilding the site.
        </p>
      </section>

      <section className="mt-5 rounded-2xl border border-line bg-white p-6">
        <h2 className="font-heading text-2xl font-bold">Ratings and reviews</h2>
        <p className="mt-2 text-muted">
          Only students who are enrolled in a course can review it, and each student can review a course once.
          On a course page, new and edited reviews appear by themselves: the page asks the server for changes
          every 5 seconds.
        </p>
      </section>

      <section className="mt-5 rounded-2xl border border-line bg-white p-6">
        <h2 className="font-heading text-2xl font-bold">Live course stats</h2>
        <p className="mt-2 text-muted">
          The number of enrolled students comes from the Enrollment service and the average rating from the
          Review service. The Course service combines them, and the page refreshes them every 5 seconds.
        </p>
      </section>

      <section className="mt-5 rounded-2xl border border-line bg-white p-6">
        <h2 className="font-heading text-2xl font-bold">Enrolling</h2>
        <p className="mt-2 text-muted">
          Press <b>Enroll now</b> on a course page. You pay on the checkout page, and your enrollment starts as
          soon as the payment is confirmed.
        </p>
      </section>

      <section className="mt-8">
        <h2 className="font-heading text-2xl font-bold">How these pages are built</h2>
        <div className="mt-4 divide-y divide-line rounded-2xl border border-line bg-white">
          {pages.map((p, i) => (
            <div key={i} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4">
              <code className="w-40 text-sm font-semibold">{p.route}</code>
              <RenderBadge method={p.method} note={p.note} />
              <p className="basis-full text-sm text-muted sm:basis-auto sm:flex-1">{p.why}</p>
            </div>
          ))}
        </div>
      </section>

      <Link href="/" className="mt-8 inline-block font-semibold text-teal">← Back to the catalog</Link>
    </main>
  );
}
