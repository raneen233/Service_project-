"use client";
// CSR + SHORT POLLING: GET /reviews/updates?since=... every 5 seconds returns only what changed.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import RenderBadge from "@/components/RenderBadge";
import type { Review, ReviewUpdates, Summary } from "@/lib/api";
import { getToken } from "@/lib/client-auth";
import { PUBLIC_API_URL } from "@/lib/config";
import { timeAgo } from "@/lib/time";
import { decodeToken, type TokenUser } from "@/lib/token";

const byNewest = (a: Review, b: Review) => +new Date(b.createdAt) - +new Date(a.createdAt);

function merge(current: Review[], incoming: Review[]) {
  const map = new Map(current.map((r) => [r._id, r])); // an edited review replaces the old copy
  for (const r of incoming) map.set(r._id, r);
  return [...map.values()].sort(byNewest);
}

function Stars({ value }: { value: number }) {
  const n = Math.round(value);
  return (
    <span className="text-amber" aria-label={`${n} stars`}>
      {"★".repeat(n)}
      <span className="text-line">{"★".repeat(5 - n)}</span>
    </span>
  );
}

export default function ReviewsPanel({ courseId, initial }: { courseId: string; initial: ReviewUpdates }) {
  const [reviews, setReviews] = useState<Review[]>([...initial.newReviews].sort(byNewest));
  const [summary, setSummary] = useState<Summary>(initial.summary);
  const [fresh, setFresh] = useState<string[]>([]); // ids that arrived while the page was open
  const since = useRef(initial.serverTime);
  const known = useRef(new Set(initial.newReviews.map((r) => r._id)));
  const [user, setUser] = useState<TokenUser | null>(null);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  // The cookie only exists in the browser, so it can only be read after mount.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setUser(decodeToken(getToken())), []);

  useEffect(() => {
    let stopped = false;
    async function poll() {
      try {
        const url = `${PUBLIC_API_URL}/reviews/updates?courseId=${courseId}&since=${encodeURIComponent(since.current)}`;
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok || stopped) return;
        const data: ReviewUpdates = await res.json();
        since.current = data.serverTime; // send this back next time
        setSummary(data.summary);
        if (data.newReviews.length > 0) {
          const added = data.newReviews.filter((r) => !known.current.has(r._id)).map((r) => r._id);
          added.forEach((id) => known.current.add(id));
          setReviews((prev) => merge(prev, data.newReviews));
          if (added.length) setFresh((prev) => [...prev, ...added]);
        }
      } catch {
        /* the next poll will try again */
      }
    }
    const timer = setInterval(poll, 5000);
    return () => { stopped = true; clearInterval(timer); };
  }, [courseId]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage(null);
    const res = await fetch(`${PUBLIC_API_URL}/reviews`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${getToken()}` },
      body: JSON.stringify({ courseId, rating, comment: comment.trim() || undefined }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const text = Array.isArray(data.message) ? data.message.join(", ") : data.message ?? "Could not post the review";
      return setMessage({ ok: false, text });
    }
    known.current.add(data._id);
    setReviews((prev) => merge(prev, [data]));
    setComment("");
    setMessage({ ok: true, text: "Thanks! Your review is posted." });
  }

  return (
    <section className="rounded-2xl border border-line bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-heading text-2xl font-bold">Reviews</h2>
        <span className="flex items-center gap-2">
          <RenderBadge method="CSR" note="short polling" />
          <span className="rounded-full bg-coral-soft px-3 py-1 text-sm font-semibold text-coral">● Live · updates every 5 seconds</span>
        </span>
      </div>

      <div className="mt-5 flex flex-wrap gap-8">
        <div>
          <p className="font-heading text-6xl font-bold">{summary.count ? summary.average.toFixed(1) : "–"}</p>
          <Stars value={summary.average} />
          <p className="mt-1 text-sm text-muted">{summary.count} review{summary.count === 1 ? "" : "s"}</p>
        </div>
        <div className="min-w-48 flex-1 space-y-1.5">
          {[5, 4, 3, 2, 1].map((n) => {
            const count = summary.distribution?.[n] ?? 0;
            const pct = summary.count ? (count / summary.count) * 100 : 0;
            return (
              <div key={n} className="flex items-center gap-3 text-sm">
                <span className="w-14 text-muted">{n} star{n > 1 ? "s" : ""}</span>
                <div className="h-2 flex-1 rounded-full bg-line">
                  <div className="h-2 rounded-full bg-amber" style={{ width: `${pct}%` }} />
                </div>
                <span className="w-6 text-right text-muted">{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6 divide-y divide-line border-t border-line">
        {reviews.length === 0 && <p className="py-6 text-muted">No reviews yet. Be the first to write one.</p>}
        {reviews.map((r) => (
          <div key={r._id} className="flex gap-3 py-4">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-soft font-bold text-violet">
              {(r.authorName ?? "S")[0].toUpperCase()}
            </span>
            <div>
              <p className="text-sm">
                <b>{r.authorName ?? "Student"}</b>{" "}
                <span className="text-muted" suppressHydrationWarning>{timeAgo(r.createdAt)}</span>{" "}
                {fresh.includes(r._id) && <span className="rounded-full bg-amber-soft px-2 py-0.5 text-xs font-semibold text-[#7A5200]">New</span>}
              </p>
              <Stars value={r.rating} />
              {r.comment && <p className="mt-1">{r.comment}</p>}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2 rounded-2xl bg-paper p-5">
        <h3 className="font-heading text-lg font-bold">Write a review</h3>
        {!user ? (
          <p className="mt-2 text-sm text-muted">
            <Link href={`/sign-in?next=/courses/${courseId}`} className="font-semibold text-teal">Sign in</Link> to write a review.
          </p>
        ) : user.role !== "student" ? (
          <p className="mt-2 text-sm text-muted">Only students can write reviews.</p>
        ) : (
          <form onSubmit={submit} className="mt-3">
            <div className="flex gap-1 text-3xl">
              {[1, 2, 3, 4, 5].map((n) => (
                <button type="button" key={n} onClick={() => setRating(n)} className={n <= rating ? "text-amber" : "text-line"} aria-label={`${n} stars`}>★</button>
              ))}
            </div>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              maxLength={1000}
              placeholder="What did you think of this course?"
              className="mt-3 w-full rounded-xl border border-muted/50 bg-white px-4 py-3 text-sm"
            />
            <div className="mt-3 flex items-center justify-between gap-4">
              <p className={`text-sm ${message ? (message.ok ? "text-teal" : "text-coral") : "text-muted"}`}>
                {message?.text ?? "Only enrolled students can post a review."}
              </p>
              <button className="rounded-xl bg-teal px-5 py-2.5 font-semibold text-white hover:bg-teal-dark">Post review</button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
