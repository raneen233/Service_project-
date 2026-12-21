import { notFound } from 'next/navigation';
import AssignmentWork from '@/components/quiz/AssignmentWork';
import { serverFetch } from '@/lib/quiz/server';
import { getCourse } from '@/lib/api';

// SSR: rendered on the server for EVERY request (never cached), so the deadline and the
// Open / Closed status are always fresh.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await serverFetch('assignment', `/assignments/${id}`, 'no-store');
  return { title: a ? `${a.title} · Assignment` : 'Assignment' };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const a = await serverFetch('assignment', `/assignments/${id}`, 'no-store');
  if (!a) notFound();
  const course = await getCourse(a.courseId).catch(() => null);
  const closed = new Date() > new Date(a.dueDate);

  return (
    <>
      <span className="pill lav">{course?.title ?? 'Course'}</span>
      <h1 style={{ margin: '12px 0 24px' }}>{a.title}</h1>

      <div className="grid2">
        <div className="stack">
          {a.description && <div className="card"><h3>Description</h3><p>{a.description}</p></div>}
          <AssignmentWork a={a} />
        </div>

        <aside className="card">
          <h3>Details</h3>
          <div className="kv"><span className="muted">Due</span><b>{new Date(a.dueDate).toISOString().replace('T', ' ').slice(0, 16)} UTC</b></div>
          <div className="kv"><span className="muted">Max score</span><b>{a.maxScore}</b></div>
          <div className="kv"><span className="muted">Status</span><span className={`pill ${closed ? 'red' : 'green'}`}>{closed ? 'Closed' : 'Open'}</span></div>
        </aside>
      </div>
    </>
  );
}
