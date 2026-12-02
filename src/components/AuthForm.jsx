"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { safeNextPath } from "@/lib/validation";

export function AuthForm({
  mode,
  nextPath = "/dashboard",
}) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [bio, setBio] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/register";
      const payload =
        mode === "login"
          ? { identifier: email, password }
          : { name, username, email, password, bio };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign-in failed. Check your details and try again.");
        return;
      }

      router.push(safeNextPath(nextPath));
      router.refresh();
    } catch {
      setError("Can't reach the server. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-border bg-surface p-7 sm:p-10">
      <div className="mb-6">
        <h1 className="font-serif text-4xl font-medium tracking-tight text-foreground">
          {mode === "login" ? "Sign in" : "Create an account"}
        </h1>
        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
          {mode === "login"
            ? "Pick up your drafts and join the conversation."
            : "Get an author page and start publishing."}
        </p>
      </div>

      {error ? (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "register" ? (
          <>
            <div>
              <label
                htmlFor="name"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Full name
              </label>
              <input
                id="name"
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Maya Lin"
                className="w-full rounded-lg border border-border bg-background px-3.5 py-3 text-sm text-foreground outline-none transition focus:border-accent"
              />
            </div>

            <div>
              <label
                htmlFor="username"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Username
              </label>
              <input
                id="username"
                type="text"
                required
                pattern="[a-z0-9_]{3,24}"
                value={username}
                onChange={(e) =>
                  setUsername(
                    e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""),
                  )
                }
                placeholder="mayalin"
                className="w-full rounded-lg border border-border bg-background px-3.5 py-3 text-sm text-foreground outline-none transition focus:border-accent"
              />
              <p className="mt-1 text-xs text-zinc-500">
                3-24 lowercase letters, numbers, or underscores.
              </p>
            </div>
          </>
        ) : null}

        <div>
          <label
            htmlFor="email"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            {mode === "login" ? "Email or username" : "Email"}
          </label>
          <input
            id="email"
            type={mode === "login" ? "text" : "email"}
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={
              mode === "login" ? "you@example.com or username" : "you@example.com"
            }
            className="w-full rounded-lg border border-border bg-background px-3.5 py-3 text-sm text-foreground outline-none transition focus:border-accent"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="mb-1.5 block text-sm font-medium text-foreground"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 6 characters"
            className="w-full rounded-lg border border-border bg-background px-3.5 py-3 text-sm text-foreground outline-none transition focus:border-accent"
          />
        </div>

        {mode === "register" ? (
          <div>
            <label
              htmlFor="bio"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Short bio <span className="text-zinc-500">(optional)</span>
            </label>
            <textarea
              id="bio"
              rows={2}
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="What you write about"
              className="w-full resize-none rounded-lg border border-border bg-background px-3.5 py-3 text-sm text-foreground outline-none transition focus:border-accent"
            />
          </div>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <>
              <span>{mode === "login" ? "Sign in" : "Create account"}</span>
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-zinc-600 dark:text-zinc-400">
        {mode === "login" ? (
          <>
            New to Inkwell?{" "}
            <Link
              href="/register"
              className="font-semibold text-accent hover:underline"
            >
              Create an account
            </Link>
          </>
        ) : (
          <>
            Already have an account?{" "}
            <Link
              href="/login"
              className="font-semibold text-accent hover:underline"
            >
              Sign in
            </Link>
          </>
        )}
      </p>
    </div>
  );
}
