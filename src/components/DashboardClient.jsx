"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Eye,
  Heart,
  Loader2,
  MessageCircle,
  Pencil,
  PenSquare,
  Trash2,
} from "lucide-react";
import { Avatar, EmptyState, formatDate } from "./Avatar";
import { ImageUploader } from "./ImageUploader";

const COLOR_OPTIONS = [
  "#0f766e",
  "#b45309",
  "#1d4ed8",
  "#be123c",
  "#6d28d9",
  "#047857",
  "#c2410c",
  "#334155",
];

export function DashboardClient({
  initialUser,
  initialPosts,
}) {
  const router = useRouter();
  const [user, setUser] = useState(initialUser);
  const [posts, setPosts] = useState(initialPosts);
  const [tab, setTab] = useState(
    "all",
  );
  const [busyId, setBusyId] = useState(null);
  const [confirmId, setConfirmId] = useState(null);

  const [name, setName] = useState(initialUser.name);
  const [bio, setBio] = useState(initialUser.bio);
  const [avatarColor, setAvatarColor] = useState(initialUser.avatarColor);
  const [avatarUrl, setAvatarUrl] = useState(initialUser.avatarUrl);
  const [avatarBusy, setAvatarBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState("");

  const publishedCount = posts.filter((p) => p.status === "published").length;
  const draftCount = posts.filter((p) => p.status === "draft").length;
  const totalViews = posts.reduce((acc, p) => acc + p.views, 0);
  const totalLikes = posts.reduce((acc, p) => acc + p.likesCount, 0);

  const filteredPosts = posts.filter((p) => {
    if (tab === "published") return p.status === "published";
    if (tab === "draft") return p.status === "draft";
    return true;
  });

  async function handleToggleStatus(post) {
    const nextStatus = post.status === "published" ? "draft" : "published";
    setBusyId(post.id);
    setActionError("");
    try {
      const res = await fetch(`/api/posts/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (res.ok) {
        const data = await res.json();
        setPosts((prev) =>
          prev.map((item) => (item.id === post.id ? data.post : item)),
        );
        router.refresh();
      } else {
        const data = await res.json().catch(() => null);
        setActionError(data?.error || "Could not update that story.");
      }
    } catch {
      setActionError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(postId) {
    setBusyId(postId);
    setActionError("");
    try {
      const res = await fetch(`/api/posts/${postId}`, { method: "DELETE" });
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.id !== postId));
        setConfirmId(null);
        router.refresh();
      } else {
        const data = await res.json().catch(() => null);
        setActionError(data?.error || "Could not delete that story.");
      }
    } catch {
      setActionError("Network error. Please try again.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveProfile(e) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg("");
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, bio, avatarColor, avatarUrl }),
      });
      const data = await res.json();
      if (!res.ok) {
        setProfileMsg(data.error || "Failed to update profile.");
        return;
      }
      setUser(data.user);
      setAvatarUrl(data.user.avatarUrl);
      setProfileMsg("Profile saved.");
      router.refresh();
    } catch {
      setProfileMsg("Network error while updating profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-surface p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <Avatar
            name={user.name}
            color={user.avatarColor}
            imageUrl={user.avatarUrl}
            size="lg"
          />
          <div>
            <h1 className="font-serif text-3xl font-medium text-foreground sm:text-4xl">
              {user.name}&apos;s Studio
            </h1>
            <p className="text-sm text-zinc-500">
              @{user.username} ·{" "}
              <Link
                href={`/authors/${user.username}`}
                className="text-accent hover:underline"
              >
                View public profile
              </Link>
            </p>
          </div>
        </div>

        <Link
          href="/posts/new"
          className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
        >
          <PenSquare className="h-4 w-4" />
          New story
        </Link>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="text-sm text-zinc-500">
            Published
          </div>
          <div className="mt-1 font-serif text-4xl font-medium text-foreground">
            {publishedCount}
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="text-sm text-zinc-500">
            Drafts
          </div>
          <div className="mt-1 font-serif text-4xl font-medium text-foreground">
            {draftCount}
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="text-sm text-zinc-500">
            Total Views
          </div>
          <div className="mt-1 font-serif text-4xl font-medium text-foreground">
            {totalViews}
          </div>
        </div>
        <div className="rounded-2xl border border-border bg-surface p-5">
          <div className="text-sm text-zinc-500">
            Total Likes
          </div>
          <div className="mt-1 font-serif text-4xl font-medium text-foreground">
            {totalLikes}
          </div>
        </div>
      </div>

      {actionError ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          {actionError}
        </div>
      ) : null}

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-3">
        {(
          [
            { key: "all", label: `All stories (${posts.length})` },
            { key: "published", label: `Published (${publishedCount})` },
            { key: "draft", label: `Drafts (${draftCount})` },
            { key: "profile", label: "Profile settings" },
          ]
        ).map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => setTab(item.key)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              tab === item.key
                ? "bg-accent text-on-accent"
                : "text-zinc-600 hover:bg-surface-muted dark:text-zinc-400"
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === "profile" ? (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-xl space-y-5 rounded-3xl border border-border bg-surface p-6 sm:p-8"
        >
          <h2 className="font-serif text-xl font-bold text-foreground">
            Author Profile
          </h2>
          {profileMsg ? (
            <div className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-sm text-accent">
              {profileMsg}
            </div>
          ) : null}

          <div>
            <label
              htmlFor="profile-name"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Display name
            </label>
            <input
              id="profile-name"
              type="text"
              required
              minLength={2}
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent"
            />
          </div>

          <div>
            <label
              htmlFor="profile-bio"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Bio
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              maxLength={240}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Tell readers a bit about yourself..."
              className="w-full resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-accent"
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-foreground">
              Profile photo
            </span>
            <ImageUploader
              kind="avatar"
              value={avatarUrl}
              onChange={setAvatarUrl}
              onBusyChange={setAvatarBusy}
              disabled={savingProfile}
            />
          </div>

          <div>
            <span className="mb-2 block text-sm font-medium text-foreground">
              Avatar color
            </span>
            <p className="mb-2 text-xs text-zinc-500">
              Shown whenever you have no profile photo.
            </p>
            <div className="flex flex-wrap gap-2.5">
              {COLOR_OPTIONS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setAvatarColor(hex)}
                  aria-label={`Select color ${hex}`}
                  className={`h-8 w-8 rounded-full transition ${
                    avatarColor === hex
                      ? "ring-2 ring-foreground ring-offset-2 ring-offset-surface"
                      : "opacity-80 hover:opacity-100"
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </div>
          </div>

          <button
            type="submit"
            disabled={savingProfile || avatarBusy}
            className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-60"
          >
            {savingProfile ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : null}
            Save profile
          </button>
        </form>
      ) : filteredPosts.length === 0 ? (
        <EmptyState
          title="No stories in this view"
          description="Write your first story or switch tabs to view other posts."
          action={
            <Link
              href="/posts/new"
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-on-accent hover:bg-accent-hover"
            >
              <PenSquare className="h-4 w-4" />
              Write a story
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post) => (
            <div
              key={post.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      post.status === "published"
                        ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                        : "bg-amber-500/10 text-amber-700 dark:text-amber-300"
                    }`}
                  >
                    {post.status === "published" ? "Published" : "Draft"}
                  </span>
                  <span className="text-xs text-zinc-500">
                    Updated {formatDate(post.updatedAt)}
                  </span>
                </div>

                <Link
                  href={`/posts/${post.slug}`}
                  className="block font-serif text-xl font-bold text-foreground hover:text-accent"
                >
                  {post.title}
                </Link>

                <div className="flex flex-wrap items-center gap-4 text-xs text-zinc-500">
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3.5 w-3.5" />
                    {post.views} views
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="h-3.5 w-3.5" />
                    {post.likesCount} likes
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <MessageCircle className="h-3.5 w-3.5" />
                    {post.commentsCount} comments
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === post.id}
                  onClick={() => handleToggleStatus(post)}
                  className="rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted disabled:opacity-50"
                >
                  {post.status === "published" ? "Move to draft" : "Publish"}
                </button>
                <Link
                  href={`/posts/${post.slug}/edit`}
                  className="inline-flex items-center gap-1 rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-foreground transition hover:bg-surface-muted"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Link>

                {confirmId === post.id ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={busyId === post.id}
                      onClick={() => handleDelete(post.id)}
                      className="rounded-full bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      Confirm
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      className="px-2 text-xs text-zinc-500"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmId(post.id)}
                    className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-500/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
