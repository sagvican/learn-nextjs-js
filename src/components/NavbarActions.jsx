"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { LayoutDashboard, LogOut, PenSquare } from "lucide-react";
import { Avatar } from "./Avatar";

export function NavbarActions({ user }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  if (!user) {
    return (
      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          href="/login"
          className="rounded-full px-4 py-1.5 text-sm font-medium text-zinc-700 transition hover:bg-surface-muted dark:text-zinc-300"
        >
          Sign in
        </Link>
        <Link
          href="/register"
          className="rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-on-accent transition hover:bg-accent-hover"
        >
          Get started
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 sm:gap-3">
      <Link
        href="/posts/new"
        className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1.5 text-sm font-medium text-on-accent transition hover:bg-accent-hover"
      >
        <PenSquare className="h-4 w-4" />
        <span className="hidden sm:inline">Write</span>
      </Link>
      <Link
        href="/dashboard"
        className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-sm font-medium text-foreground transition hover:bg-surface-muted"
      >
        <Avatar
          name={user.name}
          color={user.avatarColor}
          imageUrl={user.avatarUrl}
          size="sm"
        />
        <span className="hidden md:inline">{user.name}</span>
        <LayoutDashboard className="h-3.5 w-3.5 text-zinc-500 md:hidden" />
      </Link>
      <button
        type="button"
        onClick={handleLogout}
        disabled={signingOut}
        title="Sign out"
        className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-sm text-zinc-600 transition hover:bg-surface-muted hover:text-foreground disabled:opacity-50 dark:text-zinc-400"
      >
        <LogOut className="h-4 w-4" />
        <span className="sr-only sm:not-sr-only">
          {signingOut ? "..." : "Out"}
        </span>
      </button>
    </div>
  );
}
