// Used ONLY by Server Components (SSG / ISR / SSR). It talks to the NestJS services directly
// (inside Docker: http://quiz-service:3007), not through the /api/... proxy of the browser.
const URLS = {
  quiz: process.env.QUIZ_URL || 'http://localhost:3007',
  assignment: process.env.ASSIGNMENT_URL || 'http://localhost:3008',
};

// No logged-in user on the server: it only reads the public catalog endpoints (no token needed).

/** Returns the JSON, or null if the service is down / answers an error (the pages handle null). */
export async function serverFetch<T = any>(
  service: 'quiz' | 'assignment',
  path: string,
  next: { revalidate?: number | false } | 'no-store',
): Promise<T | null> {
  try {
    const res = await fetch(`${URLS[service]}${path}`, {
      ...(next === 'no-store' ? { cache: 'no-store' as const } : { next }),
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
