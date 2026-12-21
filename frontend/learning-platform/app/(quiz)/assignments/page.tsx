'use client';
import Link from 'next/link';
import { useState } from 'react';
import AssignmentForm from '@/components/quiz/AssignmentForm';
import Banner from '@/components/quiz/Banner';
import RequireLogin from '@/components/quiz/RequireLogin';
import Tabs from '@/components/quiz/Tabs';
import { api, isTeacher } from '@/lib/quiz/api';
import { useAuth } from '@/lib/quiz/auth';
import { usePagedList } from '@/lib/quiz/usePagedList';
import { courseTitle, useCourseScope } from '@/lib/quiz/useCourseScope';

function AssignmentCatalog() {
  const { user } = useAuth();
  const { scope, error: scopeError } = useCourseScope();
  const [course, setCourse] = useState('');
  const [search, setSearch] = useState('');
  const { items, hasMore, error, updatedAt, loadMore, reload } =
    usePagedList('assignment', '/assignments', course, 12, null, scope ? scope.allowed.join(',') : null);
  const [deleteError, setDeleteError] = useState('');

  // only assignments of real courses the user may see (students: their enrolled courses)
  const shown = scope
    ? items.filter((a) => scope.allowed.includes(a.courseId) && a.title.toLowerCase().includes(search.toLowerCase()))
    : [];

  async function remove(id: string) {
    if (!confirm('Delete this assignment and all its submissions?')) return;
    try { await api('assignment', `/assignments/${id}`, user!, { method: 'DELETE' }); reload(); }
    catch (e: any) { setDeleteError(e.message); }
  }

  return (
    <>
      <Tabs active="assignments" />
      {isTeacher(user) && <AssignmentForm onCreated={reload} titles={scope?.titles ?? {}} />}

      <div className="page-head">
        <div>
          <h2 className="catalog-title">Assignments</h2>
          <p className="muted" style={{ margin: '4px 0 0' }}>
            Refreshed every 60 seconds{updatedAt ? ` · last updated ${updatedAt.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : ''}
          </p>
        </div>
        <input className="search" placeholder="Search assignments" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      <div className="chips">
        <button className={`chip ${course === '' ? 'active' : ''}`} onClick={() => setCourse('')}>All</button>
        {(scope?.allowed ?? []).map((c) => (
          <button key={c} className={`chip ${course === c ? 'active' : ''}`} onClick={() => setCourse(c)}>{courseTitle(scope, c)}</button>
        ))}
      </div>

      {(error || deleteError || scopeError) && <p className="error">{error || deleteError || scopeError}</p>}
      {!scope && !scopeError && <p className="muted">Loading your courses…</p>}
      {scope && shown.length === 0 && (
        <p className="muted">
          {scope.allowed.length === 0
            ? <>No assignments: you are not enrolled in any course yet. <Link href="/popular-courses">Browse courses</Link></>
            : 'No assignments yet for your courses.'}
        </p>
      )}

      <div className="grid3">
        {shown.map((a) => {
          const closed = new Date() > new Date(a.dueDate);
          return (
            <div className="tile" key={a._id}>
              <Banner seed={a._id} />
              <div className="tile-body">
                <div className="tile-meta">
                  <span className="pill lav">{courseTitle(scope, a.courseId)}</span>
                  <span className={`pill ${closed ? 'red' : 'green'}`}>{closed ? 'Closed' : 'Open'}</span>
                </div>
                <h3><Link href={`/assignments/${a._id}`}>{a.title}</Link></h3>
                <div className="tile-meta">
                  <span className="muted">Due {new Date(a.dueDate).toLocaleDateString()}</span>
                  {isTeacher(user)
                    ? <button className="danger small" onClick={() => remove(a._id)}>Delete</button>
                    : <Link href={`/assignments/${a._id}`}><button className="small">Open</button></Link>}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {hasMore && <div style={{ textAlign: 'center', marginTop: 24 }}><button className="outline" onClick={loadMore}>Load more</button></div>}
    </>
  );
}

export default function Page() { return <RequireLogin><AssignmentCatalog /></RequireLogin>; }
