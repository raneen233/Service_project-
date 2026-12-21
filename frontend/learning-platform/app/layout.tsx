import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import Header from "@/components/Header";
import NotificationsProvider from "@/components/NotificationsProvider";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });

export const metadata: Metadata = { title: "Learning Platform" };

const footerLinks = [
  { href: "/popular-courses", label: "Popular courses" },
  { href: "/how-courses-work", label: "How courses work" },
  { href: "/my-enrollments", label: "My enrollments" },
  { href: "/payment-help", label: "Payment help" },
  { href: "/lesson-guide", label: "Lesson guide" },
  { href: "/quiz-guide", label: "Quiz guide" },
  { href: "/assignments", label: "Assignments" },
  { href: "/chat-guidelines", label: "Chat guidelines" },
  { href: "/top-learners", label: "Top learners" },
  { href: "/how-progress-works", label: "How progress works" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <NotificationsProvider>
          <Header />
          <div className="flex-1">{children}</div>
          <footer className="border-t border-line bg-white">
            <div className="mx-auto max-w-6xl px-6 py-5 text-sm text-muted">
              <nav className="flex flex-wrap gap-x-6 gap-y-2">
                {footerLinks.map((l) => (
                  <Link key={l.href} href={l.href} className="hover:text-teal">{l.label}</Link>
                ))}
              </nav>
              <div className="mt-4 flex justify-between">
                <span>Learning Platform · CS425 Service-Oriented Computing team project</span>
                <span>Built with Next.js and NestJS</span>
              </div>
            </div>
          </footer>
        </NotificationsProvider>
      </body>
    </html>
  );
}
