// SSR (server-side rendering): built on the server on every request, with the
// signed-in student's own data, so it is always current (for example right after paying).
import Link from "next/link";
import CourseArt from "@/components/CourseArt";
import RenderBadge from "@/components/RenderBadge";
import StatusPill from "@/components/StatusPill";
import { ENROLLMENT_URL, PAYMENT_URL } from "@/lib/config";
import { courseFrom, getCourseMap } from "@/lib/api";
import { formatMoney, placeholderCourse, type Course } from "@/lib/courses";
import { getServerToken } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

// "course" is added by the Enrollment service, which asks the Course service for each course
type EnrollmentCourse = { title: string; category: string; price: number; color?: string } | null;
type Enrollment = { _id: string; courseId: string; status: string; source: string; paymentId?: string; createdAt: string; course?: EnrollmentCourse };

/** Turns the course details that came with the enrollment into the shape CourseArt expects. */
const fromEnrollment = (e: Enrollment): Course | null =>
  e.course ? { ...placeholderCourse(e.courseId), ...e.course, color: (e.course.color ?? "teal") as Course["color"], category: e.course.category as Course["category"] } : null;
type Payment = { _id: string; courseId: string; amount: number; currency: string; status: string; createdAt: string };

async function get<T>(url: string, token: string): Promise<T> {
  const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return res.json();
}

const date = (d: string) => new Date(d).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });

export default async function MyEnrollments() {
  const { token, user } = await getServerToken();
  const renderedAt = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" });

  if (!token || !user) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <RenderBadge method="SSR" note="built on the server for each request" />
        <h1 className="mt-4 font-heading text-4xl font-bold">My enrollments</h1>
        <div className="mt-6 rounded-3xl border border-line bg-white p-8">
          <p className="text-muted">Sign in to see your courses and payments.</p>
          <Link href="/sign-in?next=/my-enrollments" className="mt-5 inline-block rounded-xl bg-teal px-5 py-3 font-semibold text-white hover:bg-teal-dark">
            Sign in
          </Link>
        </div>
      </main>
    );
  }

  let enrollments: Enrollment[] = [];
  let payments: Payment[] = [];
  let error = "";
  try {
    [enrollments, payments] = await Promise.all([
      get<Enrollment[]>(`${ENROLLMENT_URL}/enrollments/me`, token),
      get<Payment[]>(`${PAYMENT_URL}/payments/me`, token),
    ]);
  } catch {
    error = "The Enrollment or Payment service is not reachable. Start both services and reload.";
  }
  const active = enrollments.filter((e) => e.status === "active");
  const courses = await getCourseMap();

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <RenderBadge method="SSR" note={`built on the server at ${renderedAt}`} />
      <h1 className="mt-4 font-heading text-4xl font-bold">My enrollments</h1>
      <p className="mt-2 text-muted">
        Signed in as {user.role} <span className="font-mono text-sm">{user.userId}</span>
      </p>
      {error && <p className="mt-6 rounded-xl bg-coral-soft px-4 py-3 text-sm text-[#8A2D0B]">{error}</p>}

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_380px]">
        <section className="rounded-3xl border border-line bg-white p-6">
          <h2 className="font-heading text-2xl font-bold">Your courses</h2>
          <p className="mt-1 text-sm text-muted">Course names and prices come from the Enrollment service, which asks the Course service.</p>
          {active.length === 0 ? (
            <p className="mt-4 text-muted">
              You are not enrolled in any course yet.{" "}
              <Link href="/popular-courses" className="font-semibold text-teal">Browse courses</Link>
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {active.map((e) => {
                const c = fromEnrollment(e) ?? courseFrom(courses, e.courseId);
                return (
                  <li key={e._id} className="flex items-center gap-4 py-4">
                    <CourseArt course={c} className="h-14 w-14 flex-none rounded-xl" />
                    <div className="flex-1">
                      <p className="font-heading font-bold">{c.title}</p>
                      <p className="text-sm text-muted">
                        {c.category} · {e.course ? formatMoney(e.course.price) : "price unavailable"} · Enrolled {date(e.createdAt)} · {e.source === "paid" ? "paid" : "free course"}
                      </p>
                    </div>
                    <Link href={`/lessons?courseId=${e.courseId}`} className="text-sm font-semibold text-teal hover:text-teal-dark">
                      Go to lessons
                    </Link>
                    {e.paymentId && (
                      <Link href={`/payments/${e.paymentId}`} className="text-sm font-semibold text-teal hover:text-teal-dark">
                        Receipt
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="h-fit rounded-3xl border border-line bg-white p-6">
          <h2 className="font-heading text-2xl font-bold">Payment history</h2>
          {payments.length === 0 ? (
            <p className="mt-4 text-muted">No payments yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {payments.map((p) => (
                <li key={p._id} className="py-3">
                  <Link href={`/payments/${p._id}`} className="flex items-center justify-between gap-3 hover:text-teal">
                    <span>
                      <span className="block font-semibold">{courseFrom(courses, p.courseId).title}</span>
                      <span className="text-sm text-muted">{date(p.createdAt)} · {formatMoney(p.amount, p.currency)}</span>
                    </span>
                    <StatusPill status={p.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
