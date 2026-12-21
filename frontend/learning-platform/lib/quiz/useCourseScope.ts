'use client';
import { useEffect, useState } from 'react';
import { PUBLIC_API_URL, PUBLIC_ENROLLMENT_URL } from '@/lib/config';
import { authHeaders, isTeacher } from './api';
import { useAuth } from './auth';

/**
 * Which courses the quiz and assignment pages may show, and their names.
 * - titles:  every course that exists in the Course service (id -> title)
 * - allowed: students -> only the courses they are actively enrolled in;
 *            instructors and visitors -> every existing course
 * Quizzes/assignments of other or unknown courses are never shown.
 * null while it is still loading.
 */
export type CourseScope = { titles: Record<string, string>; allowed: string[] };

export function useCourseScope() {
  const { user, ready } = useAuth();
  const [scope, setScope] = useState<CourseScope | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ready) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`${PUBLIC_API_URL}/courses`, { cache: 'no-store' });
        if (!res.ok) throw new Error('The course service is not reachable.');
        const courses: { _id: string; title: string }[] = await res.json();
        const titles = Object.fromEntries(courses.map((c) => [c._id, c.title]));
        let allowed = courses.map((c) => c._id);

        if (user && !isTeacher(user)) {
          const r = await fetch(`${PUBLIC_ENROLLMENT_URL}/enrollments/me`, { headers: authHeaders(user), cache: 'no-store' });
          if (!r.ok) throw new Error('The enrollment service is not reachable.');
          const mine: { courseId: string; status: string }[] = await r.json();
          const enrolled = new Set(mine.filter((e) => e.status === 'active').map((e) => e.courseId));
          allowed = allowed.filter((id) => enrolled.has(id));
        }
        if (!cancelled) { setScope({ titles, allowed }); setError(''); }
      } catch (e: any) {
        if (!cancelled) setError(e.message);
      }
    })();
    return () => { cancelled = true; };
  }, [user, ready]);

  return { scope, error };
}

/** The course name for a pill, e.g. "Web Development with Next.js". */
export const courseTitle = (scope: CourseScope | null, id: string) => scope?.titles[id] ?? 'Course';
