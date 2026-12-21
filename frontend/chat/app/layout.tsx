import type { Metadata } from "next";
import { Inter, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });

export const metadata: Metadata = {
  title: "Learning Platform: Live and chat",
};

const links = [
  { href: "/session-schedule", label: "Live sessions" },
  { href: "/chat-room", label: "Chat room" },
  { href: "/chat-guidelines", label: "Guidelines" },
];

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${grotesk.variable}`}>
      <body className="font-sans antialiased">
        <header className="h-16 border-b border-line bg-white">
          <div className="mx-auto flex h-full max-w-6xl items-center gap-8 px-6">
            <Link href="/" className="flex items-center gap-2 font-heading text-xl font-bold">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal text-white">L</span>
              Learning Platform
            </Link>
            <nav className="flex flex-1 gap-6 text-[15px] font-medium">
              {links.map((l) => (
                <Link key={l.href} href={l.href} className="py-5 hover:text-teal">
                  {l.label}
                </Link>
              ))}
            </nav>
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-soft font-bold text-teal-dark">
              S
            </div>
          </div>
        </header>
        {children}
      </body>
    </html>
  );
}