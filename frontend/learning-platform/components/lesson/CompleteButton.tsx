"use client";
import { useEffect, useState } from "react";
import { getToken } from "@/lib/client-auth";
import { decodeToken } from "@/lib/token";
import { PUBLIC_PROGRESS_URL } from "@/lib/config";

type Summary = { completedLessons: { lessonId: string }[]; completedCount: number; totalLessons: number; percentage: number };

/**
 * "Mark as complete" for one lesson. Tells the Progress service, which keeps the student's
 * course percentage (the Lesson service tells Progress which lessons each course has).
 */
export default function CompleteButton({ courseId, lessonId }: { courseId: string; lessonId: string }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [isStudent, setIsStudent] = useState(false);

  const url = (path: string) => `${PUBLIC_PROGRESS_URL}/progress/me/${encodeURIComponent(courseId)}${path}`;
  const headers = () => ({ Authorization: `Bearer ${getToken()}` });

  useEffect(() => {
    const student = decodeToken(getToken())?.role === "student";
    setIsStudent(student);
    if (!student) return;
    fetch(url(""), { headers: headers() })
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => s && setSummary(s))
      .catch(() => setError("Could not reach the Progress service"));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [courseId, lessonId]);

  if (!isStudent) return null; // instructors don't track their own progress

  const done = !!summary?.completedLessons.some((l) => l.lessonId === lessonId);

  async function toggle() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url(`/lessons/${encodeURIComponent(lessonId)}`), {
        method: done ? "DELETE" : "POST",
        headers: headers(),
      });
      if (res.status === 404) throw new Error("Progress does not know this lesson yet. Ask the instructor to save the lesson again.");
      if (!res.ok) throw new Error(`Could not update your progress (status ${res.status}).`);
      setSummary(await res.json());
    } catch (e) {
      setError(e instanceof Error && e.message !== "Failed to fetch" ? e.message : "Could not reach the Progress service");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6 flex flex-wrap items-center gap-3">
      <button
        onClick={toggle}
        disabled={busy || !summary}
        className={
          done
            ? "rounded-xl border border-teal bg-teal-soft px-6 py-3 font-semibold text-teal-dark hover:bg-white disabled:opacity-60"
            : "rounded-xl border border-ink px-6 py-3 font-semibold hover:bg-paper disabled:opacity-60"
        }
      >
        {busy ? "Saving…" : done ? "✓ Completed (undo)" : "Mark as complete"}
      </button>
      {summary && summary.totalLessons > 0 && (
        <span className="text-sm text-muted">
          {summary.completedCount} of {summary.totalLessons} lessons · {summary.percentage}% of the course
        </span>
      )}
      {error && <span role="alert" className="text-sm font-medium text-coral">{error}</span>}
    </div>
  );
}
