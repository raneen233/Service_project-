'use client';
import Link from 'next/link';
import { ReactNode } from 'react';
import { useAuth } from '@/lib/quiz/auth';

export default function RequireLogin({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <div className="card">Please <Link href="/sign-in?next=/quizzes">sign in</Link> first.</div>;
  return <>{children}</>;
}
