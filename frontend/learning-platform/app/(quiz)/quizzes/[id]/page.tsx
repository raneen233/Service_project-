'use client';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import Leaderboard from '@/components/quiz/Leaderboard';
import RequireLogin from '@/components/quiz/RequireLogin';
import TakeQuiz from '@/components/quiz/TakeQuiz';
import { api, isTeacher } from '@/lib/quiz/api';
import { useAuth } from '@/lib/quiz/auth';
import { courseTitle, useCourseScope } from '@/lib/quiz/useCourseScope';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

function QuizDetail() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { scope } = useCourseScope();
  const [quiz, setQuiz] = useState<any>(null);
  const [attempt, setAttempt] = useState<any>(null);    // student: own attempt
  const [attempts, setAttempts] = useState<any[]>([]);   // instructor: all attempts
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setQuiz(await api('quiz', `/quizzes/${id}`, user!));
      if (isTeacher(user)) {
        setAttempts(await api('quiz', `/quizzes/${id}/attempts`, user!));
      } else {
        try { setAttempt(await api('quiz', `/quizzes/${id}/my-attempt`, user!)); }
        catch { setAttempt(null); } // 404 = not started yet
      }
      setError('');
    } catch (e: any) { setError(e.message); }
  }, [id, user]);
  useEffect(() => { load(); }, [load]);

  // the instructor's table follows the class while the quiz is running
  useEffect(() => {
    if (!isTeacher(user)) return;
    const timer = setInterval(load, 10000);
    return () => clearInterval(timer);
  }, [user, load]);

  if (!quiz) return error ? <p className="error">{error}</p> : <p className="muted">Loading...</p>;

  const teacher = isTeacher(user);
  const finished = attempt?.status === 'submitted';

  return (
    <div className="grid2">
      <div className="stack">
        {error && <p className="error">{error}</p>}

        {/* student: the quiz (starts or resumes the attempt) */}
        {!teacher && !finished && <TakeQuiz quiz={quiz} onFinished={load} />}

        {/* student: finished */}
        {!teacher && finished && (
          <div className="card">
            <span className="pill">{quiz.title}</span>
            <p className="muted" style={{ marginTop: 18 }}>Your result</p>
            <div className="result-score">{attempt.score} / {attempt.total}</div>
            <p>{Math.round((attempt.score / attempt.total) * 100)}% correct. A quiz can be taken only once.</p>
          </div>
        )}

        {/* instructor: questions with the correct answer + all attempts */}
        {teacher && (
          <>
            <div className="card">
              <span className="pill">{courseTitle(scope, quiz.courseId)}</span>
              <h2 style={{ margin: '12px 0 4px' }}>{quiz.title}</h2>
              <p className="muted">{quiz.questions.length} questions{quiz.durationMinutes ? ` · ${quiz.durationMinutes} min` : ' · no time limit'}</p>
              {quiz.questions.map((q: any, qi: number) => (
                <div className="question-edit" key={qi}>
                  <b>{qi + 1}. {q.text}</b>
                  {q.options.map((o: string, oi: number) => (
                    <div key={oi} className={`opt locked ${oi === q.correctIndex ? 'correct' : ''}`} style={{ padding: '10px 14px' }}>
                      <span className="letter">{LETTERS[oi]}</span><span>{o}</span>{oi === q.correctIndex && <span style={{ marginLeft: 'auto' }}>✔</span>}
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <div className="card">
              <h3>Attempts ({attempts.length})</h3>
              {attempts.length === 0 ? <p className="muted">No attempts yet.</p> : (
                <table>
                  <thead><tr><th>Student</th><th>Status</th><th>Score</th><th>Started</th></tr></thead>
                  <tbody>
                    {attempts.map((a) => (
                      <tr key={a._id}>
                        <td>{a.studentId}</td>
                        <td><span className={`pill ${a.status === 'submitted' ? 'green' : 'sun'}`}>{a.status === 'submitted' ? 'submitted' : 'in progress'}</span></td>
                        <td>{a.score} / {a.total}</td>
                        <td>{new Date(a.startedAt || a.createdAt).toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>

      <aside><Leaderboard quizId={id} /></aside>
    </div>
  );
}

export default function Page() { return <RequireLogin><QuizDetail /></RequireLogin>; }
