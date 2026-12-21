'use client';
import { useState } from 'react';
import { api } from '@/lib/quiz/api';
import { useAuth } from '@/lib/quiz/auth';

const emptyQuestion = () => ({ text: '', options: ['', '', '', ''], correctIndex: 0 });

export default function QuizForm({ onCreated, titles }: { onCreated: () => void; titles: Record<string, string> }) {
  const { user } = useAuth();
  const [courseId, setCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState('');
  const [questions, setQuestions] = useState([emptyQuestion()]);
  const [error, setError] = useState('');

  const update = (qi: number, patch: any) =>
    setQuestions((qs) => qs.map((q, i) => (i === qi ? { ...q, ...patch } : q)));
  const setOption = (qi: number, oi: number, value: string) =>
    update(qi, { options: questions[qi].options.map((o, i) => (i === oi ? value : o)) });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const payload = questions.map((q, qi) => {
        if (!q.options[q.correctIndex].trim()) throw new Error(`Question ${qi + 1}: the correct option is empty`);
        const filled = q.options.map((o, i) => ({ o: o.trim(), i })).filter((x) => x.o);
        return { text: q.text, options: filled.map((x) => x.o), correctIndex: filled.findIndex((x) => x.i === q.correctIndex) };
      });
      const body: any = { courseId, title, questions: payload };
      if (duration) body.durationMinutes = Number(duration);
      await api('quiz', '/quizzes', user!, { method: 'POST', body });
      setCourseId(''); setTitle(''); setDuration(''); setQuestions([emptyQuestion()]); setError('');
      onCreated();
    } catch (err: any) { setError(err.message); }
  }

  return (
    <form className="card" onSubmit={submit} style={{ marginBottom: 24 }}>
      <h3>New quiz</h3>
      <div className="row">
        <select value={courseId} onChange={(e) => setCourseId(e.target.value)} required>
          <option value="">Choose a course</option>
          {Object.entries(titles).map(([id, t]) => <option key={id} value={id}>{t}</option>)}
        </select>
        <input placeholder="Quiz title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <input type="number" min={1} placeholder="Time limit (minutes, optional)" value={duration} onChange={(e) => setDuration(e.target.value)} />
      </div>

      {questions.map((q, qi) => (
        <div className="question-edit" key={qi}>
          <input placeholder={`Question ${qi + 1}`} value={q.text} onChange={(e) => update(qi, { text: e.target.value })} required />
          {q.options.map((o, oi) => (
            <div className="opt-edit" key={oi}>
              <input type="radio" name={`correct-${qi}`} checked={q.correctIndex === oi} onChange={() => update(qi, { correctIndex: oi })} />
              <input placeholder={`Option ${oi + 1}${q.correctIndex === oi ? ' (correct answer)' : ''}`} value={o} onChange={(e) => setOption(qi, oi, e.target.value)} />
            </div>
          ))}
          {questions.length > 1 && (
            <button type="button" className="outline small" onClick={() => setQuestions(questions.filter((_, i) => i !== qi))}>Remove question</button>
          )}
        </div>
      ))}

      <div className="row" style={{ marginTop: 16 }}>
        <button type="button" className="outline" onClick={() => setQuestions([...questions, emptyQuestion()])}>+ Add question</button>
        <button type="submit">Create quiz</button>
      </div>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
