import Link from "next/link";
import { cookies } from "next/headers";
import { LESSON_URL } from "@/lib/config";
import TokenForm from "@/components/lesson/TokenForm";
import QaBoard from "@/components/lesson/QaBoard";
import CompleteButton from "@/components/lesson/CompleteButton";

export const dynamic = "force-dynamic";

type Lesson = { _id: string; courseId: string; title: string; content: string; videoUrl?: string; order: number };

export default async function LessonPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const raw = (await cookies()).get("lp_token")?.value;
  const token = raw ? decodeURIComponent(raw) : undefined;  if (!token) return <TokenForm />;

  let res: Response;
  try {
    res = await fetch(`${LESSON_URL}/lessons/${id}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
  } catch {
    return <Message text="The lesson service is not reachable. Start it on port 3003." />;
  }

  if (res.status === 401) return <TokenForm message="That token is invalid or expired." />;
  if (res.status === 403) return <Message text="You are not enrolled in this course, so the lesson content is locked." />;
  if (!res.ok) return <Message text="This lesson could not be found." />;

  const lesson: Lesson = await res.json();

  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <Link href="/lessons" className="font-medium text-teal hover:text-teal-dark">← All lessons</Link>

      <article className="mt-6 rounded-3xl border border-line bg-white p-8">
        <span className="inline-block rounded-full bg-coral-soft px-3 py-1 text-sm font-semibold text-[#8A2D0B]">
          Server-rendered (SSR)
        </span>
        <h1 className="mt-4 font-heading text-4xl font-bold">{lesson.title}</h1>
        <p className="mt-4 whitespace-pre-wrap text-lg leading-relaxed">{lesson.content}</p>
        {lesson.videoUrl && (
          <a
            href={lesson.videoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-block rounded-xl bg-teal px-6 py-3 font-semibold text-white hover:bg-teal-dark"
          >
            Watch the video
          </a>
        )}
        <CompleteButton courseId={lesson.courseId} lessonId={lesson._id} />
      </article>

      <QaBoard lessonId={lesson._id} />
    </main>
  );
}

function Message({ text }: { text: string }) {
  return (
    <main className="mx-auto max-w-3xl px-6 py-10">
      <div className="rounded-3xl border border-line bg-white p-6 text-muted">{text}</div>
    </main>
  );
}