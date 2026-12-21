'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, authHeaders } from '@/lib/quiz/api';
import { useAuth } from '@/lib/quiz/auth';

type Row = { studentId: string; points: number; score: number; total: number; answered: number; status: string };

/**
 * Live leaderboard.
 * The quiz service pushes the new ranking with Server-Sent Events every time a student answers.
 * (EventSource cannot send headers, so the stream is read with fetch.)
 * If the stream breaks, it reconnects and the ranking is also refreshed every 15 seconds.
 */
export default function Leaderboard({ quizId }: { quizId: string }) {
  const { user } = useAuth();
  const [rows, setRows] = useState<Row[]>([]);
  const [note, setNote] = useState('');
  const previous = useRef<Map<string, { points: number; rank: number }> | null>(null);

  const apply = useCallback((next: Row[]) => {
    const current = new Map(next.map((r, i) => [r.studentId, { points: r.points, rank: i + 1 }]));
    if (previous.current) {
      // "Mariam just moved up with a correct answer."
      let best: { id: string; moved: number } | null = null;
      current.forEach((now, id) => {
        const before = previous.current!.get(id);
        if (id !== user?.id && before && now.points > before.points) {
          const moved = before.rank - now.rank;
          if (!best || moved > best.moved) best = { id, moved };
        }
      });
      if (best) {
        const b = best as { id: string; moved: number };
        setNote(b.moved > 0 ? `${b.id} just moved up with a correct answer.` : `${b.id} just got a correct answer.`);
      }
    }
    previous.current = current;
    setRows(next);
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let stopped = false;
    let controller: AbortController | null = null;
    let retry: ReturnType<typeof setTimeout>;

    const refresh = async () => {
      try { const data = await api<Row[]>('quiz', `/quizzes/${quizId}/leaderboard`, user); if (!stopped) apply(data); }
      catch { /* keep the list that is on screen */ }
    };

    const connect = async () => {
      controller = new AbortController();
      try {
        const res = await fetch(`/api/quiz/quizzes/${quizId}/leaderboard/stream`, {
          headers: { ...authHeaders(user), Accept: 'text/event-stream' },
          signal: controller.signal,
          cache: 'no-store',
        });
        if (!res.ok || !res.body) throw new Error('stream failed');
        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split('\n\n');
          buffer = events.pop() || '';
          for (const ev of events) {
            const line = ev.split('\n').find((l) => l.startsWith('data:'));
            if (line && !stopped) apply(JSON.parse(line.slice(5).trim()));
          }
        }
      } catch { /* reconnect below */ }
      if (!stopped) { refresh(); retry = setTimeout(connect, 3000); }
    };

    refresh();
    connect();
    const safety = setInterval(refresh, 15000);
    return () => { stopped = true; controller?.abort(); clearTimeout(retry); clearInterval(safety); };
  }, [quizId, user, apply]);

  // top 5, plus your own row if you are further down
  const top = rows.slice(0, 5);
  const myIndex = rows.findIndex((r) => r.studentId === user?.id);
  const shown = myIndex >= 5 ? [...top, rows[myIndex]] : top;

  return (
    <div className="card">
      <h3>Live leaderboard</h3>
      <div style={{ margin: '12px 0 8px' }}><span className="live">Live</span></div>
      <p className="muted" style={{ marginTop: 0 }}>Scores move as classmates answer. No refresh needed.</p>

      {rows.length === 0 && <p className="muted">No scores yet. Be the first.</p>}
      {shown.map((r) => {
        const rank = rows.indexOf(r) + 1;
        const me = r.studentId === user?.id;
        return (
          <div key={r.studentId} className={`lb-row ${me ? 'me' : ''} ${rank === 1 ? 'gold' : ''}`}>
            <span className="lb-rank">{rank}</span>
            <span className="lb-name">{r.studentId}{me && <span className="you"> (you)</span>}</span>
            <span className="lb-points">{r.points}</span>
          </div>
        );
      })}
      {note && <p className="muted" style={{ marginBottom: 0 }}>{note}</p>}
    </div>
  );
}
