'use client';
import Link from 'next/link';
import { useState } from 'react';
import Banner from '@/components/quiz/Banner';
import QuizForm from '@/components/quiz/QuizForm';
import { api, isTeacher } from '@/lib/quiz/api';
import { useAuth } from '@/lib/quiz/auth';
import { usePagedList } from '@/lib/quiz/usePagedList';
import { courseTitle, useCourseScope } from '@/lib/quiz/useCourseScope';

type Props = { initialItems: any[] | null; courseTitles?: Record<string, string>; generatedAt: string };

export default function QuizCatalog({ initialItems, courseTitles = {}, generatedAt }: Props) {
  const { user } = useAuth();
  const { scope, error: scopeError } = useCourseScope();
  const [course, setCourse] = useState('');
  const [search, setSearch] = useState('');
  const { items, hasMore, error, updatedAt, loadMore, reload } =
    usePagedList('quiz', '/quizzes', course, 12, initialItems, scope ? scope.allowed.join(',') : null);
  const [deleteError, setDeleteError] = useState('');

  // The ISR page is built with the public catalog (quizzes of existing courses). Once the browser
  // knows who is signed in, students see only the quizzes of the courses they are enrolled in.
  const shown = (scope
    ? items.filter((q) => scope.allowed.includes(q.courseId))
    : items.filter((q) => q.courseId in courseTitles)
  ).filter((q) => q.title.toLowerCase().includes(search.toLowerCase()));
  const nameOf = (id: string) => scope?.titles[id] ?? courseTitles[id] ?? courseTitle(scope, id);
  // before the browser refreshes the list, show the time the server built this page
  const stamp = updatedAt ?? new Date(generatedAt);
  const loggedOut = !user && initialItems === null;

  async function remove(id: string) {
    if (!confirm('Delete this quiz and all its attempts?')) return;
    try { await api('quiz', `/quizzes/${id}`, user!, { method: 'DELETE' }); reload(); }
    catch (e: any) { setDeleteError(e.message); }
  }

  return (
    <>
      {isTeacher(user) && <QuizForm onCreated={reload} titles={scope?.titles ?? {}} />}

      <div className="page-head">
        <div>
          <h2 className="catalog-title">Quiz catalog</h2>
          <p className="muted" style={{ margin: '4px 0 0' }}>
            Refreshed every 60 seconds · last updated{' '}
            <span suppressHydrationWarning>{stamp.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</span>
          </p>
        </div>
        <input className="search" placeholder="Search quizzes" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="chips">
        <button className={`chip ${course === '' ? 'active' : ''}`} onClick={() => setCourse('')}>All</button>
        {(scope?.allowed ?? []).map((c) => (
          <button key={c} className={`chip ${course === c ? 'active' : ''}`} onClick={() => setCourse(c)}>{courseTitle(scope, c)}</button>
        ))}
      </div>

      {(error || deleteError || scopeError) && <p className="error">{error || deleteError || scopeError}</p>}
      {loggedOut && <div className="card">Please <Link href="/sign-in?next=/quizzes">sign in</Link> first.</div>}
            {!loggedOut && shown.length === 0 && (
        <p className="muted">
          {scope && scope.allowed.length === 0
            ? <>No quizzes: you are not enrolled in any course yet. <Link href="/popular-courses">Browse courses</Link></>
            : 'No quizzes yet for your courses.'}
        </p>
      )}

      <div className="grid3">
        {shown.map((q) => (
          <div className="tile" key={q._id}>
            <Banner seed={q._id} />
            <div className="tile-body">
              <span className="pill">{nameOf(q.courseId)}</span>
              <h3><Link href={`/quizzes/${q._id}`}>{q.title}</Link></h3>
              <div className="tile-meta">
                <span className="muted">{q.questionCount} questions{q.durationMinutes ? ` · ${q.durationMinutes} min` : ''}</span>
                {isTeacher(user)
                  ? <button className="danger small" onClick={() => remove(q._id)}>Delete</button>
                  : <Link href={`/quizzes/${q._id}`}><button className="small">Open</button></Link>}
              </div>
            </div>
          </div>
        ))}
      </div>
      {hasMore && <div style={{ textAlign: 'center', marginTop: 24 }}><button className="outline" onClick={loadMore}>Load more</button></div>}
    </>
  );
}
