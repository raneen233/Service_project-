'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api';
import { useAuth } from './auth';

/**
 * Loads a list page by page ("Load more") and refreshes it every 60 seconds,
 * like the course catalog in the design ("Refreshed every 60 seconds").
 */
export function usePagedList(
  service: 'quiz' | 'assignment',
  path: string,
  courseId: string,
  limit = 12,
  initial: any[] | null = null,   // first page already rendered on the server (ISR)
  allowedKey: string | null = null, // comma-separated course ids the user may see (null = still loading)
) {
  const { user } = useAuth();
  const [items, setItems] = useState<any[]>(initial ?? []);
  const [hasMore, setHasMore] = useState(!!initial && initial.length === limit);
  const [error, setError] = useState('');
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [courses, setCourses] = useState<string[]>(
    Array.from(new Set((initial ?? []).map((i) => i.courseId))).sort() as string[],
  );
  const pages = useRef(1);

  const load = useCallback(async () => {
    if (!user || allowedKey === null) return;
    if (!courseId && allowedKey === '') {   // not enrolled in any course: nothing to load
      setItems([]); setHasMore(false); setUpdatedAt(new Date()); setError(''); return;
    }
    try {
      let all: any[] = [];
      let last: any[] = [];
      for (let p = 1; p <= pages.current; p++) {
        const q = new URLSearchParams({ page: String(p), limit: String(limit) });
        if (courseId) q.set('courseId', courseId);
        else q.set('courseIds', allowedKey);
        last = await api(service, `${path}?${q.toString()}`, user);
        all = all.concat(last);
        if (last.length < limit) break;
      }
      setItems(all);
      setHasMore(last.length === limit);
      setUpdatedAt(new Date());
      setCourses((prev) => Array.from(new Set([...prev, ...all.map((i) => i.courseId)])).sort());
      setError('');
    } catch (e: any) { setError(e.message); }
  }, [user, service, path, courseId, limit, allowedKey]);

  useEffect(() => {
    pages.current = 1;
    load();
    const timer = setInterval(load, 60000);
    return () => clearInterval(timer);
  }, [load]);

  const loadMore = () => { pages.current += 1; load(); };
  return { items, hasMore, error, updatedAt, courses, loadMore, reload: load };
}
