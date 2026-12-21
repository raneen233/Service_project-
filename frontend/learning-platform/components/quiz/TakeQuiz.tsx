'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '@/lib/quiz/api';
import { useAuth } from '@/lib/quiz/auth';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const fmt = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;

type Session = { status: string; deadlineAt: string | null; serverNow: string; answers: number[] };

/**
 * One question at a time, like the design.
 * - The server starts the attempt and owns the deadline (the timer here only shows it).
 * - An answer is saved (and scored) when you press "Next question"; after that it is locked.
 * - "Submit quiz" finishes the attempt. When the time ends it is submitted automatically.
 */
export default function TakeQuiz({ quiz, onFinished }: { quiz: any; onFinished: () => void }) {
  const { user } = useAuth();
  const total = quiz.questions.length;

  const [ready, setReady] = useState(false);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<number[]>(() => new Array(total).fill(-1)); // what the student picked
  const [locked, setLocked] = useState<boolean[]>(() => new Array(total).fill(false)); // saved on the server
  const [left, setLeft] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const deadline = useRef<number | null>(null); // in the clock of this browser
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const finishing = useRef(false);

  // start the attempt (or resume it after a refresh)
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const s = await api<Session>('quiz', `/quizzes/${quiz._id}/start`, user!, { method: 'POST' });
        if (cancelled) return;
        setAnswers(s.answers);
        setLocked(s.answers.map((a) => a >= 0));
        const firstOpen = s.answers.findIndex((a) => a < 0);
        setIndex(firstOpen === -1 ? total - 1 : firstOpen);
        if (s.deadlineAt) {
          const clockDifference = new Date(s.serverNow).getTime() - Date.now(); // server clock - my clock
          deadline.current = new Date(s.deadlineAt).getTime() - clockDifference;
        }
        setReady(true);
      } catch (e: any) {
        if (cancelled) return;
        if (/already submitted/i.test(e.message)) onFinished();
        else setError(e.message);
      }
    })();
    return () => { cancelled = true; };
  }, [quiz._id, user, total, onFinished]);

  const finish = useCallback(async (auto: boolean) => {
    if (finishing.current) return;
    if (!auto && answersRef.current.includes(-1) && !confirm('Some questions are unanswered. Submit anyway?')) return;
    finishing.current = true;
    setBusy(true);
    try {
      await api('quiz', `/quizzes/${quiz._id}/submit`, user!, { method: 'POST', body: { answers: answersRef.current } });
      onFinished();
    } catch (e: any) {
      setError(e.message);
      finishing.current = false;
      setBusy(false);
      if (/already submitted|time is over/i.test(e.message)) onFinished();
    }
  }, [quiz._id, user, onFinished]);

  // countdown (only for quizzes with a time limit)
  useEffect(() => {
    if (!ready || deadline.current === null) return;
    const tick = () => {
      const s = Math.max(0, Math.round((deadline.current! - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) finish(true);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [ready, finish]);

  const choose = (oi: number) => {
    if (locked[index]) return;
    setAnswers(answers.map((a, i) => (i === index ? oi : a)));
  };

  async function next() {
    const pick = answers[index];
    if (pick >= 0 && !locked[index]) {
      try {
        await api('quiz', `/quizzes/${quiz._id}/answers/${index}`, user!, { method: 'PUT', body: { answer: pick } });
        setLocked(locked.map((l, i) => (i === index ? true : l)));
      } catch (e: any) { setError(e.message); return; }
    }
    setError('');
    setIndex(index + 1);
  }

  if (!ready) return <div className="card">{error ? <p className="error" style={{ margin: 0 }}>{error}</p> : <p className="muted" style={{ margin: 0 }}>Starting the quiz...</p>}</div>;

  const q = quiz.questions[index];
  const answered = locked.filter(Boolean).length;
  const last = index === total - 1;

  return (
    <div className="card quiz-card">
      <div className="quiz-top">
        <span className="pill">{quiz.title}</span>
        {left !== null && (
          <span className={`timer ${left < 60 ? 'low' : ''}`}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2M9 2h6" />
            </svg>
            {fmt(left)} left
          </span>
        )}
      </div>

      <div className="progress-line"><span>Question {index + 1} of {total}</span><span>{answered} answered</span></div>
      <div className="bar"><div style={{ width: `${((index + 1) / total) * 100}%` }} /></div>

      <h2 className="question-text">{q.text}</h2>
      {q.options.map((o: string, oi: number) => (
        <div key={oi} onClick={() => choose(oi)}
          className={`opt ${answers[index] === oi ? 'selected' : ''} ${locked[index] ? 'locked' : ''}`}>
          <span className="dot" />
          <span className="letter">{LETTERS[oi]}</span>
          <span>{o}</span>
        </div>
      ))}
      <p className="muted hint">
        {locked[index] ? 'This answer is saved. You cannot change it.' : 'Your answer is saved when you press Next question.'}
      </p>

      {error && <p className="error">{error}</p>}
      <div className="quiz-nav">
        <button className="outline" disabled={index === 0} onClick={() => setIndex(index - 1)}>Previous</button>
        {last
          ? <button disabled={busy} onClick={() => finish(false)}>Submit quiz</button>
          : <button onClick={next}>Next question</button>}
      </div>
    </div>
  );
}
