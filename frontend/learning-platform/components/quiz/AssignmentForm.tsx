'use client';
import { useState } from 'react';
import { api } from '@/lib/quiz/api';
import { useAuth } from '@/lib/quiz/auth';

export default function AssignmentForm({ onCreated, titles }: { onCreated: () => void; titles: Record<string, string> }) {
  const { user } = useAuth();
  const blank = { courseId: '', title: '', description: '', dueDate: '', maxScore: 100 };
  const [form, setForm] = useState(blank);
  const [error, setError] = useState('');
  const set = (k: string, v: any) => setForm({ ...form, [k]: v });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api('assignment', '/assignments', user!, {
        method: 'POST',
        body: { ...form, dueDate: new Date(form.dueDate).toISOString(), maxScore: Number(form.maxScore) },
      });
      setForm(blank); setError(''); onCreated();
    } catch (err: any) { setError(err.message); }
  }

  return (
    <form className="card" onSubmit={submit} style={{ marginBottom: 24 }}>
      <h3>New assignment</h3>
      <div className="row">
        <select value={form.courseId} onChange={(e) => set('courseId', e.target.value)} required>
          <option value="">Choose a course</option>
          {Object.entries(titles).map(([id, t]) => <option key={id} value={id}>{t}</option>)}
        </select>
        <input placeholder="Title" value={form.title} onChange={(e) => set('title', e.target.value)} required />
      </div>
      <textarea placeholder="Description" value={form.description} onChange={(e) => set('description', e.target.value)} />
      <div className="row">
        <label className="field">Due date<input type="datetime-local" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} required /></label>
        <label className="field">Max score<input type="number" min={1} value={form.maxScore} onChange={(e) => set('maxScore', e.target.value)} required /></label>
      </div>
      <button type="submit">Create assignment</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
