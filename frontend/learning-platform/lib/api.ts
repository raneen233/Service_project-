// Server-side data helpers for Member 1's pages (catalog, course page). Everything goes through the API Gateway.
import { API_URL, ENROLLMENT_URL } from "./config";
import { placeholderCourse, type Course } from "./courses";

export type LiveSession = { _id: string; courseId: string; title: string; startsAt: string; meetingUrl: string };
export type Rating = { average: number; count: number };
export type Review = { _id: string; userId: string; authorName?: string; rating: number; comment?: string; createdAt: string; updatedAt: string };
export type Summary = { average: number; count: number; distribution: Record<string, number> };
export type ReviewUpdates = { serverTime: string; summary: Summary; newReviews: Review[] };
export type LiveStats = { students: number; average: number; reviews: number };
export type Lesson = { _id: string; title: string; order: number };

// ---------- ISR (home page): every fetch is cached for 60 seconds ----------
export async function getCourses(): Promise<Course[] | null> {
  try {
    const res = await fetch(`${API_URL}/courses`, { next: { revalidate: 60 } });
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export async function getUpcomingSessions(): Promise<LiveSession[]> {
  try {
    const res = await fetch(`${API_URL}/sessions`, { next: { revalidate: 60 } });
    if (!res.ok) return [];
    const all: LiveSession[] = await res.json();
    return all.filter((s) => new Date(s.startsAt) > new Date()); // the service sorts by start time
  } catch {
    return [];
  }
}

export async function getRatings(courses: Course[]): Promise<Record<string, Rating>> {
  const rows = await Promise.all(
    courses.map(async (c): Promise<[string, Rating]> => {
      try {
        const res = await fetch(`${API_URL}/reviews/summary?courseId=${c._id}`, { next: { revalidate: 60 } });
        if (!res.ok) return [c._id, { average: 0, count: 0 }];
        const s = await res.json();
        return [c._id, { average: s.average ?? 0, count: s.count ?? 0 }];
      } catch {
        return [c._id, { average: 0, count: 0 }];
      }
    }),
  );
  return Object.fromEntries(rows);
}

// ---------- SSR (course page and other per-visitor pages): never cached ----------
const fresh = { cache: "no-store" } as const;

export async function getCourse(id: string): Promise<Course | null> {
  const res = await fetch(`${API_URL}/courses/${id}`, fresh);
  if (res.status === 404 || res.status === 400) return null; // 400 = not a valid id
  if (!res.ok) throw new Error("The Course service returned an error");
  return res.json();
}

/** Course names for server pages that only know course ids (payments, my enrollments, my progress). */
export async function getCourseMap(): Promise<Record<string, Course>> {
  try {
    const res = await fetch(`${API_URL}/courses`, { next: { revalidate: 30 } });
    const list: Course[] = res.ok ? await res.json() : [];
    return Object.fromEntries(list.map((c) => [c._id, c]));
  } catch {
    return {};
  }
}
export const courseFrom = (map: Record<string, Course>, id: string) => map[id] ?? placeholderCourse(id);

// The Lesson service needs a login, so the visitor's token is forwarded from the cookie.
export async function getLessons(courseId: string, token: string | null) {
  if (!token) return { lessons: [] as Lesson[], needsLogin: true };
  try {
    const res = await fetch(`${API_URL}/lessons?courseId=${courseId}`, { ...fresh, headers: { Authorization: `Bearer ${token}` } });
    if (res.status === 401) return { lessons: [] as Lesson[], needsLogin: true };
    return { lessons: res.ok ? ((await res.json()) as Lesson[]) : [], needsLogin: false };
  } catch {
    return { lessons: [] as Lesson[], needsLogin: false };
  }
}

export async function getReviewUpdates(courseId: string): Promise<ReviewUpdates | null> {
  try {
    const res = await fetch(`${API_URL}/reviews/updates?courseId=${courseId}`, fresh); // no "since": returns everything
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export async function getLiveStats(courseId: string): Promise<LiveStats | null> {
  try {
    const res = await fetch(`${API_URL}/courses/${courseId}/live-stats`, fresh);
    return res.ok ? res.json() : null;
  } catch {
    return null;
  }
}

export async function isEnrolled(courseId: string, token: string | null): Promise<boolean> {
  if (!token) return false;
  try {
    const res = await fetch(`${ENROLLMENT_URL}/enrollments/me`, { ...fresh, headers: { Authorization: `Bearer ${token}` } });
    if (!res.ok) return false;
    const list: { courseId: string; status: string }[] = await res.json();
    return list.some((e) => e.courseId === courseId && e.status === "active");
  } catch {
    return false;
  }
}
