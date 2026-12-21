import QuizCatalog from '@/components/quiz/QuizCatalog';
import Tabs from '@/components/quiz/Tabs';
import { serverFetch } from '@/lib/quiz/server';
import { getCourses } from '@/lib/api';

// ISR: Next builds this page, keeps it, and rebuilds it in the background at most once every 60 seconds.
export const revalidate = 60;
export const metadata = { title: 'Quizzes · Learning Platform' };

export default async function Page() {
  // if the quiz service is down (for example during `next build`) this is null and the browser loads the list itself
  const first = await serverFetch<any[]>('quiz', '/quizzes?page=1&limit=12', { revalidate: 60 });
  // course names for the pills, fetched when the page is (re)built, like the quizzes
  const courses = await getCourses().catch(() => null);
  const courseTitles = Object.fromEntries((courses ?? []).map((c) => [c._id, c.title]));
  return (
    <>
      <Tabs active="quizzes" />
      <QuizCatalog initialItems={first} courseTitles={courseTitles} generatedAt={new Date().toISOString()} />
    </>
  );
}
