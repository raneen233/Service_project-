import Link from 'next/link';

export default function Tabs({ active }: { active: 'quizzes' | 'assignments' }) {
  return (
    <div className="tabs">
      <Link href="/quizzes" className={`tab ${active === 'quizzes' ? 'active' : ''}`}>Quizzes</Link>
      <Link href="/assignments" className={`tab ${active === 'assignments' ? 'active' : ''}`}>Assignments</Link>
    </div>
  );
}
