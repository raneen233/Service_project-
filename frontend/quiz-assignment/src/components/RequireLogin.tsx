'use client';
import Link from 'next/link';
import { ReactNode } from 'react';
import { useAuth } from '@/lib/auth';

export default function RequireLogin({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  if (!ready) return null;
  if (!user) return <div className="card">Please <Link href="/">choose a user</Link> first.</div>;
  return <>{children}</>;
}
