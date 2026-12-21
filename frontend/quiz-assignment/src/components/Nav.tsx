'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '@/lib/auth';

// Same menu as the website design. Quizzes and Assignments are this part of the project;
// the other pages belong to the other team members.
const LINKS = [
  { href: '/courses', label: 'Courses', match: ['/courses'] },
  { href: '/lessons', label: 'Lessons', match: ['/lessons'] },
  { href: '/quizzes', label: 'Quizzes', match: ['/quizzes', '/assignments'] },
  { href: '/live', label: 'Live and chat', match: ['/live'] },
  { href: '/progress', label: 'My progress', match: ['/progress'] },
];

export default function Nav() {
  const { user, logout } = useAuth();
  const path = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="topbar">
      <div className="topbar-inner">
        <Link href="/" className="brand">
          <span className="brand-mark">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" />
            </svg>
          </span>
          Learning Platform
        </Link>

        <nav className="nav-links">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={`navlink ${l.match.some((m) => path.startsWith(m)) ? 'active' : ''}`}>
              {l.label}
            </Link>
          ))}
        </nav>

        <span className="spacer" />
        {user ? (
          <>
            <button className="bell" aria-label="Notifications" title="Notifications (Notification service)">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8a6 6 0 10-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 01-3.4 0" />
              </svg>
            </button>
            <div className="nav-user">
              <button className="avatar" onClick={() => setOpen(!open)} aria-label="Account">
                {user.id.charAt(0).toUpperCase()}
              </button>
              {open && (
                <div className="menu">
                  <b>{user.id}</b>
                  <div className="muted" style={{ marginBottom: 12 }}>{user.role}</div>
                  <button className="outline small" onClick={() => { setOpen(false); logout(); }}>Switch user</button>
                </div>
              )}
            </div>
          </>
        ) : null}
      </div>
    </header>
  );
}
