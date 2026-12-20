import './globals.css';
import type { ReactNode } from 'react';
import { Inter, Space_Grotesk } from 'next/font/google';
import { AuthProvider } from '@/lib/auth';
import Nav from '@/components/Nav';

const body = Inter({ subsets: ['latin'], variable: '--font-body' });
const head = Space_Grotesk({ subsets: ['latin'], variable: '--font-head' });

export const metadata = { title: 'Learning Platform · Quizzes and Assignments' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${head.variable}`}>
      <body>
        <AuthProvider>
          <Nav />
          <main>{children}</main>
        </AuthProvider>
      </body>
    </html>
  );
}
