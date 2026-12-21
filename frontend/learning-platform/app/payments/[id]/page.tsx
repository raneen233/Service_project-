// SSR (server-side rendering): the receipt is built on the server on every request,
// so it always shows the payment's current status (the design's "Confirmation" step).
import Link from "next/link";
import { notFound } from "next/navigation";
import CourseArt from "@/components/CourseArt";
import RenderBadge from "@/components/RenderBadge";
import StatusPill from "@/components/StatusPill";
import { PAYMENT_URL } from "@/lib/config";
import { courseFrom, getCourseMap } from "@/lib/api";
import { formatMoney } from "@/lib/courses";
import { getServerToken } from "@/lib/server-auth";

export const dynamic = "force-dynamic";

type Payment = {
  _id: string;
  courseId: string;
  amount: number;
  currency: string;
  status: "pending" | "succeeded" | "failed";
  createdAt: string;
  completedAt?: string;
  webhookEventId?: string;
  webhookDelivered: boolean;
  webhookAttempts: number;
  webhookDeliveredAt?: string;
  webhookLastError?: string;
};

const when = (d?: string) =>
  d ? new Date(d).toLocaleString("en-US", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", second: "2-digit" }) : "–";

export default async function Receipt({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { token } = await getServerToken();
  const renderedAt = new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", second: "2-digit" });

  if (!token) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="text-muted">
          <Link href={`/sign-in?next=/payments/${id}`} className="font-semibold text-teal">Sign in</Link> to see this receipt.
        </p>
      </main>
    );
  }

  let res: Response;
  try {
    res = await fetch(`${PAYMENT_URL}/payments/${encodeURIComponent(id)}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    throw new Error("The Payment service is not reachable.");
  }
  if (res.status === 404 || res.status === 400) notFound();
  if (res.status === 403 || res.status === 401) {
    return (
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="rounded-xl bg-coral-soft px-4 py-3 text-[#8A2D0B]">This receipt belongs to another account.</p>
      </main>
    );
  }
  const p: Payment = await res.json();
  const course = courseFrom(await getCourseMap(), p.courseId);

  const rows: [string, React.ReactNode][] = [
    ["Status", <StatusPill key="s" status={p.status} />],
    ["Amount", formatMoney(p.amount, p.currency)],
    ["Order created", when(p.createdAt)],
    ["Payment completed", when(p.completedAt)],
    ["Payment ID", <span key="id" className="font-mono text-xs">{p._id}</span>],
  ];
  const webhookRows: [string, React.ReactNode][] = [
    ["Event ID", <span key="e" className="font-mono text-xs">{p.webhookEventId ?? "–"}</span>],
    ["Delivered to Enrollment service", p.webhookDelivered ? "Yes" : "Not yet"],
    ["Delivered at", when(p.webhookDeliveredAt)],
    ["Delivery attempts", String(p.webhookAttempts)],
    ...(p.webhookLastError ? [["Last error", p.webhookLastError] as [string, React.ReactNode]] : []),
  ];

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <RenderBadge method="SSR" note={`built on the server at ${renderedAt}`} />
      <h1 className="mt-4 font-heading text-4xl font-bold">
        {p.status === "succeeded" ? "Payment confirmed" : p.status === "failed" ? "Payment declined" : "Payment pending"}
      </h1>

      <section className="mt-6 rounded-3xl border border-line bg-white p-6">
        <div className="flex items-center gap-4">
          <CourseArt course={course} className="h-16 w-16 flex-none rounded-xl" />
          <div>
            <p className="font-heading text-xl font-bold">{course.title}</p>
            <p className="text-sm text-muted">
              {p.status === "succeeded" ? "You are enrolled: lessons, quizzes and chat are open." : "No enrollment was created."}
            </p>
          </div>
        </div>
        <Table rows={rows} />
      </section>

      <section className="mt-6 rounded-3xl border border-line bg-white p-6">
        <h2 className="font-heading text-2xl font-bold">Webhook delivery</h2>
        <p className="mt-1 text-sm text-muted">
          Proof of the real-time feature: the Payment service pushed this event to the Enrollment service.
        </p>
        <Table rows={webhookRows} />
      </section>

      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/my-enrollments" className="rounded-xl bg-teal px-5 py-3 font-semibold text-white hover:bg-teal-dark">My enrollments</Link>
        <Link href="/popular-courses" className="rounded-xl border border-ink/70 px-5 py-3 font-semibold hover:bg-white">Back to the courses</Link>
      </div>
    </main>
  );
}

function Table({ rows }: { rows: [string, React.ReactNode][] }) {
  return (
    <dl className="mt-5 divide-y divide-line border-t border-line">
      {rows.map(([k, v]) => (
        <div key={k} className="flex items-center justify-between gap-4 py-3 text-sm">
          <dt className="text-muted">{k}</dt>
          <dd className="text-right font-medium">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
