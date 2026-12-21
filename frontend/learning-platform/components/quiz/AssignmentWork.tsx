'use client';
import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { api, isTeacher } from '@/lib/quiz/api';
import { useAuth } from '@/lib/quiz/auth';

function GradeRow({ s, max, onGraded }: { s: any; max: number; onGraded: () => void }) {
  const { user } = useAuth();
  const [score, setScore] = useState<string>(s.score ?? '');
  const [feedback, setFeedback] = useState<string>(s.feedback ?? '');
  const [error, setError] = useState('');

  async function grade() {
    try {
      await api('assignment', `/assignments/submissions/${s._id}/grade`, user!, {
        method: 'PATCH', body: { score: Number(score), feedback },
      });
      setError(''); onGraded();
    } catch (e: any) { setError(e.message); }
  }

  return (
    <div className="card">
      <div className="tile-meta">
        <b>{s.studentId}</b>
        <span className={`pill ${s.status === 'graded' ? 'green' : 'sun'}`}>{s.status}</span>
      </div>
      <p>{s.content}</p>
      {s.fileUrl && <p><a href={s.fileUrl} target="_blank" rel="noreferrer">{s.fileUrl}</a></p>}
      <p className="muted">Submitted {new Date(s.submittedAt).toLocaleString()}</p>
      <div className="row">
        <input type="number" min={0} max={max} placeholder={`Score (max ${max})`} value={score} onChange={(e) => setScore(e.target.value)} />
        <input placeholder="Feedback" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        <button onClick={grade} disabled={score === ''}>{s.status === 'graded' ? 'Update grade' : 'Grade'}</button>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}


// CSR part of the page: everything that depends on WHO is logged in (own submission, grading).
// The assignment itself (title, description, deadline) was already rendered on the server (SSR).
export default function AssignmentWork({ a }: { a: any }) {
  const id = a._id;
  const { user } = useAuth();
  const [mine, setMine] = useState<any>(null);   // student: own submission
  const [subs, setSubs] = useState<any[]>([]);     // instructor: all submissions
  const [content, setContent] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    try {
      if (isTeacher(user)) {
        setSubs(await api('assignment', `/assignments/${id}/submissions`, user));
      } else {
        try {
          const m = await api('assignment', `/assignments/${id}/submissions/me`, user);
          setMine(m); setContent(m.content); setFileUrl(m.fileUrl || '');
        } catch { setMine(null); } // 404 = nothing submitted yet
      }
      setError('');
    } catch (e: any) { setError(e.message); }
  }, [id, user]);
  useEffect(() => { load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api('assignment', `/assignments/${id}/submissions`, user!, {
        method: 'POST', body: { content, ...(fileUrl ? { fileUrl } : {}) },
      });
      load();
    } catch (err: any) { setError(err.message); }
  }

  if (!user) return <div className="card">Please <Link href="/sign-in?next=/assignments">sign in</Link> to submit or grade.</div>;
  const closed = new Date() > new Date(a.dueDate);
  const teacher = isTeacher(user);

  return (
    <div className="stack">
      {error && <p className="error">{error}</p>}

      {!teacher && (
        <div className="kv"><span className="muted">Your work</span>
          <span className={`pill ${mine ? (mine.status === 'graded' ? 'green' : 'sun') : 'lav'}`}>{mine ? mine.status : 'not submitted'}</span>
        </div>
      )}

      {!teacher && mine?.status === 'graded' && (
        <div className="card">
          <p className="muted">Your grade</p>
          <div className="result-score">{mine.score} / {a.maxScore}</div>
          {mine.feedback && <p>Feedback: {mine.feedback}</p>}
        </div>
      )}

      {!teacher && mine?.status !== 'graded' && (
        closed ? <div className="card"><p className="error" style={{ margin: 0 }}>The deadline has passed.</p></div> : (
          <form className="card" onSubmit={submit}>
            <h3>{mine ? 'Update your submission' : 'Your submission'}</h3>
            <label className="field">Your answer
              <textarea value={content} onChange={(e) => setContent(e.target.value)} required />
            </label>
            <label className="field">File link (optional)
              <input value={fileUrl} onChange={(e) => setFileUrl(e.target.value)} placeholder="https://..." />
            </label>
            <button type="submit" style={{ marginTop: 16 }}>{mine ? 'Re-submit' : 'Submit'}</button>
            {mine && <div className="notice">Submitted. You can re-submit until the deadline or until it is graded.</div>}
          </form>
        )
      )}

      {teacher && (
        <>
          <h3>Submissions ({subs.length})</h3>
          {subs.length === 0 && <p className="muted">No submissions yet.</p>}
          {subs.map((s) => <GradeRow key={s._id} s={s} max={a.maxScore} onGraded={load} />)}
        </>
      )}
    </div>
  );
}
