import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { NavbarActions } from "./NavbarActions";
import { ThemeToggle } from "./ThemeToggle";

export async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="font-serif text-2xl font-semibold tracking-tight text-foreground"
          >
            Inkwell<span className="text-accent">.</span>
          </Link>
          <nav className="hidden items-center gap-5 text-sm font-medium text-zinc-600 sm:flex dark:text-zinc-400">
            <Link href="/" className="transition hover:text-foreground">
              Explore
            </Link>
            {user ? (
              <Link
                href="/dashboard"
                className="transition hover:text-foreground"
              >
                Studio
              </Link>
            ) : null}
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <NavbarActions user={user} />
        </div>
      </div>
    </header>
  );
}

export function NavbarSkeleton() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
            href="/"
            className="font-serif text-2xl font-semibold tracking-tight text-foreground"
          >
            Inkwell<span className="text-accent">.</span>
          </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />
          <div className="h-8 w-36 animate-pulse rounded-full bg-surface-muted" />
        </div>
      </div>
    </header>
  );
}
