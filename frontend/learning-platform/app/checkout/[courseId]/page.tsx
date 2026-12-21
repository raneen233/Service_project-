"use client";
// CSR (client-side rendering): this page is built in the browser.
// It is interactive (payment method, form, Pay button, live status) and talks directly
// to the Payment service (3006) and the Enrollment service (3005) from the browser.

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import CourseArt from "@/components/CourseArt";
import RenderBadge from "@/components/RenderBadge";
import { getToken } from "@/lib/client-auth";
import { PUBLIC_ENROLLMENT_URL, PUBLIC_PAYMENT_URL } from "@/lib/config";
import { useCourse } from "@/lib/course-lookup";
import { formatMoney } from "@/lib/courses";
import { decodeToken } from "@/lib/token";

type Payment = {
  _id: string;
  courseId: string;
  amount: number;
  currency: string;
  status: "pending" | "succeeded" | "failed";
  createdAt: string;
  webhookDelivered: boolean;
  webhookDeliveredAt?: string;
};

type Stage =
  | "loading" // preparing the order
  | "signin" // no login token
  | "already" // already enrolled in this course
  | "ready" // order created, waiting for the student to pay
  | "provider" // the (simulated) payment provider screen is open
  | "waiting" // payment sent, waiting for the webhook to enroll the student
  | "done" // enrollment activated
  | "declined" // payment declined
  | "error";

const METHODS = [
  { id: "card", label: "Bank card", hint: "Visa, Mastercard" },
  { id: "wallet", label: "Mobile wallet", hint: "Pay from your phone" },
  { id: "code", label: "Pay code", hint: "Pay at a nearby outlet" },
];

const time = (d?: string | Date) =>
  d ? new Date(d).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "";

async function api<T>(url: string, token: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init?.headers },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(Array.isArray(data.message) ? data.message.join(", ") : data.message ?? `Error ${res.status}`);
  return data as T;
}

// Is this student actively enrolled in the course? Uses the signed-in route GET /enrollments/me,
// which the API gateway exposes. (GET /enrollments/check is for services only and is not exposed.)
async function isEnrolled(token: string, courseId: string): Promise<boolean> {
  const mine = await api<{ courseId: string; status: string }[]>(`${PUBLIC_ENROLLMENT_URL}/enrollments/me`, token);
  return mine.some((e) => e.courseId === courseId && e.status === "active");
}

export default function CheckoutPage() {
  const { courseId } = useParams<{ courseId: string }>();
  const course = useCourse(courseId);

  const [stage, setStage] = useState<Stage>("loading");
  const [error, setError] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [payment, setPayment] = useState<Payment | null>(null);
  const [method, setMethod] = useState("card");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [sentAt, setSentAt] = useState<Date | null>(null);
  const [activatedAt, setActivatedAt] = useState<Date | null>(null);

  // 1. On load: check login, check enrollment, then create (or reuse) the pending order
  const prepare = useCallback(async () => {
    const t = getToken();
    setToken(t);
    const user = decodeToken(t);
    if (!t || !user) return setStage("signin");
    try {
      if (await isEnrolled(t, courseId)) return setStage("already");
      const p = await api<Payment>(`${PUBLIC_PAYMENT_URL}/payments/checkout`, t, {
        method: "POST",
        body: JSON.stringify({ courseId }),
      });
      setPayment(p);
      setStage("ready");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStage("error");
    }
  }, [courseId]);

  useEffect(() => {
    prepare();
  }, [prepare]);

  // 2. The student clicks "Pay": open the simulated provider screen
  function onPay(e: React.FormEvent) {
    e.preventDefault();
    setSentAt(new Date());
    setStage("provider");
  }

  // 3. The provider screen answers. The Payment service finalizes the payment and pushes
  //    the signed webhook to the Enrollment service, which enrolls the student.
  async function onProviderResult(result: "success" | "fail") {
    if (!payment || !token) return;
    setStage("waiting");
    try {
      const res = await api<{ payment: Payment; webhook: { delivered: boolean; error?: string } }>(
        `${PUBLIC_PAYMENT_URL}/payments/${payment._id}/simulate`,
        token,
        { method: "POST", body: JSON.stringify({ result }) },
      );
      setPayment(res.payment);
      if (res.payment.status === "failed") return setStage("declined");
      if (!res.webhook.delivered) throw new Error(`Payment received, but enrollment is delayed: ${res.webhook.error}`);

      // Confirm with the Enrollment service itself that the webhook created the enrollment
      if (!(await isEnrolled(token, courseId))) throw new Error("Payment received, but the enrollment was not found yet.");
      setActivatedAt(new Date());
      setStage("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStage("error");
    }
  }

  const price = payment ? formatMoney(payment.amount, payment.currency) : stage === "already" ? "Paid" : "…";
  const paid = stage === "waiting" || stage === "done" || stage === "declined";
  const finished = stage === "done" || stage === "already";
  const step = finished ? 3 : 2;

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <RenderBadge method="CSR" note="built in your browser" />
      <h1 className="mt-4 font-heading text-4xl font-bold">Checkout</h1>

      {/* Steps: Review order / Payment / Confirmation */}
      <ol className="mt-5 flex flex-wrap items-center gap-6 text-sm">
        {["Review order", "Payment", "Confirmation"].map((label, i) => {
          const n = i + 1;
          const complete = n < step || (n === 3 && finished);
          const current = n === step && !complete;
          return (
            <li key={label} className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold ${
                  complete ? "border-teal bg-teal text-white" : current ? "border-teal text-teal" : "border-muted/50 text-muted"
                }`}
              >
                {complete ? "✓" : n}
              </span>
              <span className={current ? "font-semibold" : "text-muted"}>{label}</span>
            </li>
          );
        })}
      </ol>

      <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_320px]">
        <div className="space-y-6">
          {stage === "loading" && <Card><p className="text-muted">Preparing your order…</p></Card>}

          {stage === "signin" && (
            <Card>
              <h2 className="font-heading text-2xl font-bold">Sign in to enroll</h2>
              <p className="mt-2 text-muted">You need to be signed in as a student to pay for a course.</p>
              <Link href={`/sign-in?next=/checkout/${courseId}`} className="mt-5 inline-block rounded-xl bg-teal px-5 py-3 font-semibold text-white hover:bg-teal-dark">
                Sign in
              </Link>
            </Card>
          )}

          {stage === "already" && (
            <Card>
              <h2 className="font-heading text-2xl font-bold">You are already enrolled</h2>
              <p className="mt-2 text-muted">Lessons, quizzes and chat for {course.title} are open to you.</p>
              <Link href="/my-enrollments" className="mt-5 inline-block rounded-xl bg-teal px-5 py-3 font-semibold text-white hover:bg-teal-dark">
                Go to my enrollments
              </Link>
            </Card>
          )}

          {stage === "error" && (
            <Card>
              <h2 className="font-heading text-2xl font-bold text-coral">Something went wrong</h2>
              <p className="mt-2 text-muted">{error}</p>
              <button onClick={() => { setError(""); setStage("loading"); prepare(); }} className="mt-5 rounded-xl border border-ink/70 px-5 py-3 font-semibold hover:bg-paper">
                Try again
              </button>
            </Card>
          )}

          {(stage === "ready" || stage === "provider" || paid) && payment && (
            <>
              <Card>
                <h2 className="font-heading text-2xl font-bold">Payment method</h2>
                <div className="mt-4 space-y-3">
                  {METHODS.map((m) => (
                    <label
                      key={m.id}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3.5 ${
                        method === m.id ? "border-teal bg-teal-soft" : "border-muted/40 bg-white"
                      }`}
                    >
                      <input type="radio" name="method" checked={method === m.id} onChange={() => setMethod(m.id)} disabled={paid} className="accent-teal" />
                      <span className="font-semibold">{m.label}</span>
                      <span className="ml-auto text-sm text-muted">{m.hint}</span>
                    </label>
                  ))}
                </div>
              </Card>

              <Card>
                <h2 className="font-heading text-2xl font-bold">Your details</h2>
                <form onSubmit={onPay} className="mt-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="text-sm font-semibold">
                      Full name
                      <input required value={name} onChange={(e) => setName(e.target.value)} disabled={paid} className="mt-1.5 w-full rounded-xl border border-muted/50 px-4 py-3 font-normal" />
                    </label>
                    <label className="text-sm font-semibold">
                      Email for the receipt
                      <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} disabled={paid} placeholder="you@example.com" className="mt-1.5 w-full rounded-xl border border-muted/50 px-4 py-3 font-normal" />
                    </label>
                  </div>
                  <button disabled={stage !== "ready"} className="mt-5 w-full rounded-xl bg-teal py-3.5 font-semibold text-white hover:bg-teal-dark disabled:opacity-60">
                    Pay {price}
                  </button>
                  <p className="mt-3 text-center text-sm text-muted">
                    You will be sent to the payment provider to finish. This is a test provider: no real money is taken.
                  </p>
                </form>
              </Card>

              <StatusCard stage={stage} payment={payment} sentAt={sentAt} activatedAt={activatedAt} />

              {stage === "done" && (
                <Card>
                  <h2 className="font-heading text-2xl font-bold">You are enrolled 🎉</h2>
                  <p className="mt-2 text-muted">The payment service told the enrollment service automatically, by webhook.</p>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link href={`/payments/${payment._id}`} className="rounded-xl bg-teal px-5 py-3 font-semibold text-white hover:bg-teal-dark">View receipt</Link>
                    <Link href="/my-enrollments" className="rounded-xl border border-ink/70 px-5 py-3 font-semibold hover:bg-paper">My enrollments</Link>
                  </div>
                </Card>
              )}
              {stage === "declined" && (
                <Card>
                  <h2 className="font-heading text-2xl font-bold text-coral">Payment declined</h2>
                  <p className="mt-2 text-muted">You were not charged and not enrolled. You can start a new order.</p>
                  <button onClick={() => { setStage("loading"); setSentAt(null); prepare(); }} className="mt-5 rounded-xl border border-ink/70 px-5 py-3 font-semibold hover:bg-paper">
                    Try again
                  </button>
                </Card>
              )}
            </>
          )}
        </div>

        {/* Order summary */}
        <aside className="h-fit rounded-3xl border border-line bg-white p-6">
          <h2 className="font-heading text-2xl font-bold">Order summary</h2>
          <div className="mt-4 flex items-center gap-3">
            <CourseArt course={course} className="h-16 w-16 flex-none rounded-xl" />
            <div>
              <p className="font-heading font-bold leading-tight">{course.title}</p>
              {course.lessons > 0 && <p className="text-sm text-muted">{course.lessons} lessons</p>}
            </div>
          </div>
          <dl className="mt-5 space-y-2 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-muted">Course price</dt><dd>{price}</dd></div>
            <div className="flex justify-between"><dt className="text-muted">Discount</dt><dd>{payment ? formatMoney(0, payment.currency) : "…"}</dd></div>
          </dl>
          <div className="mt-3 flex justify-between border-t border-line pt-3 text-lg font-bold">
            <span>Total</span><span>{price}</span>
          </div>
          <p className="mt-4 rounded-xl bg-amber-soft px-4 py-3 text-sm text-[#7A5200]">
            Your enrollment starts as soon as the payment is confirmed.
          </p>
          <Link href="/popular-courses" className="mt-4 inline-block text-sm font-semibold text-teal hover:text-teal-dark">
            Back to the courses
          </Link>
        </aside>
      </div>

      {stage === "provider" && payment && (
        <ProviderScreen amount={price} onResult={onProviderResult} onCancel={() => setStage("ready")} />
      )}
    </main>
  );
}

function Card({ children }: { children: React.ReactNode }) {
  return <section className="rounded-3xl border border-line bg-white p-6">{children}</section>;
}

/** The timeline from the design: Order created → Sent to provider → Waiting → Enrollment activated */
function StatusCard({ stage, payment, sentAt, activatedAt }: { stage: Stage; payment: Payment; sentAt: Date | null; activatedAt: Date | null }) {
  const pill =
    stage === "done" ? ["Confirmed", "bg-teal-soft text-teal-dark"]
    : stage === "declined" ? ["Declined", "bg-coral-soft text-[#8A2D0B]"]
    : stage === "waiting" || stage === "provider" ? ["Waiting for the provider", "bg-coral-soft text-[#8A2D0B]"]
    : ["Waiting for payment", "bg-amber-soft text-[#7A5200]"];

  const steps = [
    { title: "Order created", sub: time(payment.createdAt), state: "done" },
    { title: "Payment sent to the provider", sub: time(sentAt ?? undefined), state: sentAt ? "done" : "todo" },
    {
      title: stage === "declined" ? "Payment declined" : "Waiting for confirmation",
      sub:
        stage === "declined"
          ? "The provider declined the payment. Nothing was charged."
          : "The payment service tells the enrollment service automatically (webhook) when your payment goes through. You do not need to refresh this page.",
      state: stage === "done" ? "done" : stage === "declined" ? "failed" : stage === "waiting" || stage === "provider" ? "current" : "todo",
    },
    {
      title: "Enrollment activated",
      sub: activatedAt ? `${time(activatedAt)} · Lessons, quizzes and chat unlock right away.` : "Lessons, quizzes and chat unlock right away.",
      state: stage === "done" ? "done" : "todo",
    },
  ];

  return (
    <Card>
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-2xl font-bold">Payment status</h2>
        <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold ${pill[1]}`}>
          <span className="h-1.5 w-1.5 rounded-full bg-current" /> {pill[0]}
        </span>
      </div>
      <ol className="mt-5">
        {steps.map((s, i) => (
          <li key={s.title} className="relative flex gap-4 pb-5 last:pb-0">
            {i < steps.length - 1 && <span className="absolute left-[15px] top-8 h-[calc(100%-28px)] w-0.5 bg-line" />}
            <span
              className={`relative z-10 flex h-8 w-8 flex-none items-center justify-center rounded-full border-2 text-sm font-bold ${
                s.state === "done" ? "border-teal bg-teal text-white"
                : s.state === "current" ? "animate-pulse border-amber bg-amber-soft"
                : s.state === "failed" ? "border-coral bg-coral text-white"
                : "border-line bg-white"
              }`}
            >
              {s.state === "done" ? "✓" : s.state === "failed" ? "✕" : ""}
            </span>
            <div>
              <p className={`font-semibold ${s.state === "todo" ? "text-muted" : ""}`}>{s.title}</p>
              {s.sub && <p className="text-sm text-muted">{s.sub}</p>}
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

/** Simulated payment provider (no real provider in this project). */
function ProviderScreen({ amount, onResult, onCancel }: { amount: string; onResult: (r: "success" | "fail") => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 px-6" role="dialog" aria-modal="true" aria-label="Test payment provider">
      <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl">
        <span className="rounded-full bg-amber-soft px-3 py-1 text-xs font-semibold text-[#7A5200]">Test payment provider</span>
        <h2 className="mt-4 font-heading text-2xl font-bold">Confirm payment of {amount}</h2>
        <p className="mt-2 text-sm text-muted">
          This screen stands in for a real provider. Choose what the provider answers: the Payment service then sends
          the result to the Enrollment service by webhook.
        </p>
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button onClick={() => onResult("fail")} className="rounded-xl border border-coral py-3 font-semibold text-coral hover:bg-coral-soft">Decline</button>
          <button onClick={() => onResult("success")} className="rounded-xl bg-teal py-3 font-semibold text-white hover:bg-teal-dark">Approve</button>
        </div>
        <button onClick={onCancel} className="mt-4 w-full text-sm text-muted hover:text-ink">Cancel</button>
      </div>
    </div>
  );
}
