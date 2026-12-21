import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import UserBadge from "@/components/UserBadge";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });

export const metadata: Metadata = {
  title: "Learning Platform: Enrollment and payment",
};

const links = [
  { href: "/popular-courses", label: "Courses" },
  { href: "/my-enrollments", label: "My enrollments" },
  { href: "/payment-help", label: "Payment help" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="flex min-h-screen flex-col font-sans antialiased">
        <header className="h-16 border-b border-line bg-white">
          <div className="mx-auto flex h-full max-w-6xl items-center gap-8 px-6">
            <Link href="/" className="flex items-center gap-2 font-heading text-xl font-bold">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal text-white">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="currentColor" aria-hidden>
                  <path d="M12 3 1 9l11 6 9-4.9V17h2V9L12 3Zm-6 9.2V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-3.8l-6 3.3-6-3.3Z" />
                </svg>
              </span>
              Learning Platform
            </Link>
            <nav className="flex flex-1 gap-6 text-[15px] font-medium">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="py-5 hover:text-teal">
                  {l.label}
                </Link>
              ))}
            </nav>
            <UserBadge />
          </div>
        </header>
        <div className="flex-1">{children}</div>
        <footer className="border-t border-line bg-white">
          <div className="mx-auto flex max-w-6xl justify-between px-6 py-5 text-sm text-muted">
            <span>Learning Platform · Enrollment and Payment services</span>
            <span>Built with Next.js and NestJS</span>
          </div>
        </footer>
      </body>
    </html>
  );
}
