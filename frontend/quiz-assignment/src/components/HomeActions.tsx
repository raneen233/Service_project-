'use client';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';

export default function HomeActions() {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="row" style={{ marginTop: 26 }}>
      <Link href="/quizzes"><button>Browse quizzes</button></Link>
      <Link href="/assignments"><button className="outline">See assignments</button></Link>
    </div>
  );
}
