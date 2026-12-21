"use client";

import { useEffect, useState } from "react";
import { PUBLIC_QA_URL } from "@/lib/config";

type Question = { _id: string; lessonId: string; userId: string; text: string; createdAt: string };
type Answer = { _id: string; questionId: string; userId: string; text: string; createdAt: string };

const QA = PUBLIC_QA_URL;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function api(path: string, init: RequestInit = {}) {
    const m = document.cookie.match(/(?:^|; )lp_token=([^;]*)/);
  const token = m ? decodeURIComponent(m[1]) : "";
  return fetch(`${QA}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(init.headers ?? {}),
    },
  });
}

export default function QaBoard({ lessonId }: { lessonId: string }) {
  const [questions, setQuestions] = useState<Question[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [open, setOpen] = useState<Question | null>(null);
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [reply, setReply] = useState("");
  const [polling, setPolling] = useState(false);

  // load the questions of this lesson
  useEffect(() => {
    (async () => {
      try {
        const r = await api(`/questions?lessonId=${encodeURIComponent(lessonId)}`);
        if (!r.ok) return setError(`Could not load questions (status ${r.status}).`);
        setQuestions(await r.json());
      } catch {
        setError("The Q&A service is not reachable. Is it running on port 3004?");
      }
    })();
  }, [lessonId]);

  // long polling: while a question is open, keep one request waiting for new answers
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const ctrl = new AbortController();

    (async () => {
      setAnswers([]);
      let list: Answer[] = [];
      try {
        const r = await api(`/questions/${open._id}/answers`, { signal: ctrl.signal });
        if (r.ok) list = await r.json();
      } catch {
        return;
      }
      if (cancelled) return;
      list.sort((a, b) => +new Date(a.createdAt) - +new Date(b.createdAt));
      setAnswers(list);

      // ask only for answers newer than the last one we know (server timestamps)
      let since = list.length ? list[list.length - 1].createdAt : open.createdAt;
      setPolling(true);

      while (!cancelled) {
        try {
          const r = await api(
            `/questions/${open._id}/answers/wait?since=${encodeURIComponent(since)}`,
            { signal: ctrl.signal },
          );
          if (!r.ok) {
            await sleep(3000);
            continue;
          }
          const fresh: Answer[] = await r.json();
          if (fresh.length > 0) {
            since = fresh[fresh.length - 1].createdAt;
            setAnswers((prev) => [...prev, ...fresh.filter((f) => !prev.some((p) => p._id === f._id))]);
          }
          // an empty list is a timeout: loop and ask again
        } catch {
          if (cancelled) break;
          await sleep(3000);
        }
      }
    })();

    return () => {
      cancelled = true;
      ctrl.abort();
      setPolling(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?._id]);

  async function ask(e: React.FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setError("");
    const r = await api("/questions", { method: "POST", body: JSON.stringify({ lessonId, text: t }) });
    if (r.status === 403) return setError("Only students enrolled in this course can ask questions.");
    if (!r.ok) return setError(`Could not post the question (status ${r.status}).`);
    const q: Question = await r.json();
    setQuestions((prev) => [q, ...prev]);
    setText("");
  }

  async function answer(e: React.FormEvent) {
    e.preventDefault();
    const t = reply.trim();
    if (!t || !open) return;
    setError("");
    const r = await api(`/questions/${open._id}/answers`, { method: "POST", body: JSON.stringify({ text: t }) });
    if (r.status === 403) return setError("Only students enrolled in this course can answer.");
    if (!r.ok) return setError(`Could not post the answer (status ${r.status}).`);
    setReply("");
    // no need to add it by hand: the waiting request brings it back
  }

  return (
    <section className="mt-10">
      <h2 className="font-heading text-2xl font-semibold">Questions and answers</h2>

      <form onSubmit={ask} className="mt-4 flex gap-3">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ask a question about this lesson"
          aria-label="Your question"
          className="h-12 flex-1 rounded-xl border border-[#8A8576] px-4"
        />
        <button className="h-12 rounded-xl bg-teal px-6 font-semibold text-white hover:bg-teal-dark">Ask</button>
      </form>

      {error && <p role="alert" className="mt-3 text-sm font-medium text-coral">{error}</p>}

      <ul className="mt-6 space-y-3">
        {questions.length === 0 && !error && (
          <li className="rounded-3xl border border-line bg-white p-5 text-muted">No questions yet.</li>
        )}
        {questions.map((q) => {
          const isOpen = open?._id === q._id;
          return (
            <li key={q._id} className="rounded-3xl border border-line bg-white p-5">
              <button
                onClick={() => setOpen(isOpen ? null : q)}
                className="flex w-full items-start justify-between gap-4 text-left"
              >
                <span>
                  <span className="block font-semibold">{q.text}</span>
                  <span className="text-sm text-muted">asked by {q.userId}</span>
                </span>
                <span className="font-semibold text-teal">{isOpen ? "Close" : "Open"}</span>
              </button>

              {isOpen && (
                <div className="mt-4 border-t border-line pt-4">
                  <span className="inline-flex items-center gap-2 rounded-full bg-coral-soft px-3 py-1 text-sm font-semibold text-[#8A2D0B]">
                    <span className={`h-2 w-2 rounded-full bg-coral ${polling ? "animate-pulse" : ""}`} />
                    {polling ? "Waiting for answers (long polling)" : "Connecting"}
                  </span>

                  <ul className="mt-4 space-y-3">
                    {answers.length === 0 && <li className="text-muted">No answers yet.</li>}
                    {answers.map((a) => (
                      <li key={a._id} className="rounded-2xl bg-paper p-4">
                        <div className="text-xs font-semibold text-teal-dark">{a.userId}</div>
                        <div className="whitespace-pre-wrap break-words">{a.text}</div>
                      </li>
                    ))}
                  </ul>

                  <form onSubmit={answer} className="mt-4 flex gap-3">
                    <input
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      placeholder="Write an answer"
                      aria-label="Your answer"
                      className="h-12 flex-1 rounded-xl border border-[#8A8576] px-4"
                    />
                    <button className="h-12 rounded-xl border border-ink px-6 font-semibold hover:bg-paper">Answer</button>
                  </form>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}