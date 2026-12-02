import Link from "next/link";
import { Suspense } from "react";
import { Geist_Mono, Hanken_Grotesk, Newsreader } from "next/font/google";
import { Navbar, NavbarSkeleton } from "@/components/Navbar";
import "./globals.css";

const ui = Hanken_Grotesk({
  variable: "--font-ui",
  subsets: ["latin"],
});

const text = Newsreader({
  variable: "--font-text",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata = {
  title: "Inkwell — Writing worth reading",
  description:
    "Essays on software, data and design. Read, write and publish on Inkwell.",
};

// Runs before first paint so the page never flashes the wrong theme.
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("inkwell-theme");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.dataset.theme=d?"dark":"light";r.style.colorScheme=d?"dark":"light"}catch(e){}})()`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${ui.variable} ${text.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="flex min-h-full flex-col bg-background text-foreground">
        <Suspense fallback={<NavbarSkeleton />}>
          <Navbar />
        </Suspense>
        <main className="flex-1">{children}</main>
        <footer className="mt-24 border-t border-border">
          <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 text-sm text-zinc-600 sm:flex-row sm:items-center sm:justify-between sm:px-6 dark:text-zinc-400">
            <span className="font-serif text-lg text-foreground">
              Inkwell<span className="text-accent">.</span>
            </span>
            <nav className="flex gap-6">
              <Link href="/" className="hover:text-foreground">
                Read
              </Link>
              <Link href="/posts/new" className="hover:text-foreground">
                Write
              </Link>
              <Link href="/dashboard" className="hover:text-foreground">
                Your stories
              </Link>
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
