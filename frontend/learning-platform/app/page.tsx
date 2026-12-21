// ISR: built once, then rebuilt on the server at most every 60 seconds.
// The fetches in lib/api.ts also use revalidate: 60, so the services are not called on every visit.
import Link from "next/link";
import CatalogGrid from "@/components/CatalogGrid";
import RenderBadge from "@/components/RenderBadge";
import { getCourses, getRatings, getUpcomingSessions } from "@/lib/api";

export const revalidate = 60;

const TZ = "Africa/Cairo";
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: TZ });
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: TZ });

export default async function Home() {
  const [courses, sessions] = await Promise.all([getCourses(), getUpcomingSessions()]);
  const ratings = courses ? await getRatings(courses) : {};
  // the service returns the newest course first; the design lists the oldest first
  const items = [...(courses ?? [])].reverse().map((course) => ({
    course,
    rating: ratings[course._id]?.average ?? 0,
    reviews: ratings[course._id]?.count ?? 0,
  }));
  const titleOf = (id: string) => courses?.find((c) => c._id === id)?.title ?? "";
  const updatedAt = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: TZ });
  const [next, then] = sessions;

  return (
    <main>
      <section className="mx-auto grid max-w-6xl gap-10 px-6 pt-12 lg:grid-cols-2 lg:items-center">
        <div>
          <RenderBadge method="ISR" note="rebuilt on the server every 60 seconds" />
          <h1 className="mt-5 font-heading text-5xl font-bold leading-tight">Learn with your instructors, live.</h1>
          <p className="mt-4 max-w-md text-lg text-muted">
            Pick a course, watch the lessons, ask questions and join the live class chat, all in one place.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href="#catalog" className="rounded-xl bg-teal px-6 py-3 font-semibold text-white hover:bg-teal-dark">Browse courses</a>
            <Link href="/session-schedule" className="rounded-xl border border-ink/70 px-6 py-3 font-semibold hover:bg-white">
              See live sessions
            </Link>
          </div>
        </div>

        <div className="rounded-3xl border border-line bg-white p-6 shadow-sm">
          {next ? (
            <>
              <div className="flex items-center justify-between text-sm">
                <span className="rounded-full bg-coral-soft px-3 py-1 font-semibold text-coral">● Next live session</span>
                <span className="text-muted">{day(next.startsAt)}</span>
              </div>
              <h2 className="mt-4 font-heading text-2xl font-bold">{next.title}</h2>
              <p className="mt-2 text-sm text-muted">{time(next.startsAt)} · {titleOf(next.courseId)}</p>
              {then && (
                <p className="mt-4 border-t border-line pt-4 text-sm text-muted">
                  Then: <b className="text-ink">{then.title}</b> · {day(then.startsAt)}, {time(then.startsAt)}
                </p>
              )}
              <a href={next.meetingUrl} target="_blank" rel="noreferrer" className="mt-5 block rounded-xl bg-teal py-3 text-center font-semibold text-white hover:bg-teal-dark">
                Join the meeting
              </a>
            </>
          ) : (
            <p className="text-muted">No live sessions are scheduled yet. Check back soon.</p>
          )}
        </div>
      </section>

      <CatalogGrid items={items} updatedAt={updatedAt} failed={courses === null} />
    </main>
  );
}
