"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  Check,
  Heart,
  Loader2,
  MessageCircle,
  Pencil,
  Share2,
  Trash2,
} from "lucide-react";
import { Avatar, formatDate } from "./Avatar";

export function PostEngagement({
  postId,
  postSlug,
  isAuthor,
  isPublished,
  initialLikesCount,
  initialIsLiked,
  initialComments,
  currentUser,
}) {
  const router = useRouter();
  const [likesCount, setLikesCount] = useState(initialLikesCount);
  const [isLiked, setIsLiked] = useState(initialIsLiked);
  const [liking, setLiking] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmDeletePost, setConfirmDeletePost] = useState(false);
  const [deletingPost, setDeletingPost] = useState(false);

  const [comments, setComments] = useState(initialComments);
  const [commentText, setCommentText] = useState("");
  const [postingComment, setPostingComment] = useState(false);
  const [commentError, setCommentError] = useState("");

  async function handleToggleLike() {
    if (!currentUser) {
      router.push(`/login?next=${encodeURIComponent(`/posts/${postSlug}`)}`);
      return;
    }
    if (!isPublished || liking) return;

    setLiking(true);
    const prevLiked = isLiked;
    const prevCount = likesCount;
    setIsLiked(!prevLiked);
    setLikesCount(prevCount + (prevLiked ? -1 : 1));

    try {
      const res = await fetch(`/api/posts/${postId}/like`, {
        method: "POST",
      });
      if (!res.ok) {
        setIsLiked(prevLiked);
        setLikesCount(prevCount);
        return;
      }
      const data = await res.json();
      setIsLiked(data.isLiked);
      setLikesCount(data.likesCount);
    } catch {
      setIsLiked(prevLiked);
      setLikesCount(prevCount);
    } finally {
      setLiking(false);
    }
  }

  async function handleCopyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  }

  async function handleDeletePost() {
    setDeletingPost(true);
    try {
      const res = await fetch(`/api/posts/${postId}`, { method: "DELETE" });
      if (res.ok) {
        router.push("/dashboard");
        router.refresh();
      }
    } finally {
      setDeletingPost(false);
    }
  }

  async function handleAddComment(e) {
    e.preventDefault();
    if (!currentUser) {
      router.push(`/login?next=${encodeURIComponent(`/posts/${postSlug}`)}`);
      return;
    }
    const content = commentText.trim();
    if (!content) return;

    setCommentError("");
    setPostingComment(true);
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCommentError(data.error || "Could not post comment.");
        return;
      }
      setComments((prev) => [data.comment, ...prev]);
      setCommentText("");
    } catch {
      setCommentError("Network error while posting comment.");
    } finally {
      setPostingComment(false);
    }
  }

  async function handleDeleteComment(commentId) {
    try {
      const res = await fetch(`/api/comments/${commentId}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setComments((prev) => prev.filter((c) => c.id !== commentId));
      }
    } catch {
      // ignore
    }
  }

  return (
    <div className="mt-10 space-y-10">
      {/* Action bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-y border-border py-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggleLike}
            disabled={!isPublished || liking}
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
              isLiked
                ? "border-rose-500/40 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                : "border-border bg-surface text-zinc-700 hover:bg-surface-muted dark:text-zinc-300"
            } disabled:opacity-50`}
          >
            <Heart className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`} />
            <span>{likesCount}</span>
          </button>

          <a
            href="#comments"
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-surface-muted dark:text-zinc-300"
          >
            <MessageCircle className="h-4 w-4" />
            <span>{comments.length}</span>
          </a>

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-zinc-700 transition hover:bg-surface-muted dark:text-zinc-300"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-accent" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Share2 className="h-4 w-4" />
                <span>Share</span>
              </>
            )}
          </button>
        </div>

        {isAuthor ? (
          <div className="flex items-center gap-2">
            <Link
              href={`/posts/${postSlug}/edit`}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-surface-muted"
            >
              <Pencil className="h-3.5 w-3.5" />
              Edit
            </Link>
            {confirmDeletePost ? (
              <div className="flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1">
                <button
                  type="button"
                  onClick={handleDeletePost}
                  disabled={deletingPost}
                  className="rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                >
                  {deletingPost ? "Deleting..." : "Confirm delete"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeletePost(false)}
                  className="px-2 text-xs text-zinc-500 hover:text-foreground"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeletePost(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-4 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-500/10"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            )}
          </div>
        ) : null}
      </div>

      {/* Comments */}
      <section id="comments" className="space-y-6">
        <h2 className="font-serif text-2xl font-bold text-foreground">
          Responses ({comments.length})
        </h2>

        {!isPublished ? (
          <p className="rounded-2xl border border-border bg-surface p-5 text-sm text-zinc-600 dark:text-zinc-400">
            Comments are enabled once this draft is published.
          </p>
        ) : currentUser ? (
          <form
            onSubmit={handleAddComment}
            className="rounded-2xl border border-border bg-surface p-5"
          >
            <div className="mb-3 flex items-center gap-2.5">
              <Avatar
                name={currentUser.name}
                color={currentUser.avatarColor}
                imageUrl={currentUser.avatarUrl}
                size="sm"
              />
              <span className="text-sm font-medium text-foreground">
                {currentUser.name}
              </span>
            </div>
            {commentError ? (
              <p className="mb-2 text-xs text-rose-600">{commentError}</p>
            ) : null}
            <textarea
              rows={3}
              maxLength={1000}
              required
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Share your thoughts on this story..."
              className="w-full resize-none rounded-xl border border-border bg-background p-3 text-sm text-foreground outline-none transition focus:border-accent"
            />
            <div className="mt-3 flex items-center justify-between">
              <span className="text-xs text-zinc-500">
                {commentText.length}/1000
              </span>
              <button
                type="submit"
                disabled={postingComment || !commentText.trim()}
                className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-50"
              >
                {postingComment ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : null}
                Post response
              </button>
            </div>
          </form>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border bg-surface p-5">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Sign in to join the conversation and leave a response.
            </p>
            <Link
              href={`/login?next=${encodeURIComponent(`/posts/${postSlug}`)}`}
              className="rounded-full bg-accent px-4 py-1.5 text-sm font-medium text-on-accent transition hover:bg-accent-hover"
            >
              Sign in to comment
            </Link>
          </div>
        )}

        <div className="space-y-4">
          {comments.length === 0 ? (
            <p className="text-sm text-zinc-500">
              No responses yet. Be the first to share your perspective.
            </p>
          ) : (
            comments.map((comment) => {
              const canDelete =
                currentUser &&
                (currentUser.id === comment.authorId || isAuthor);
              return (
                <div
                  key={comment.id}
                  className="rounded-2xl border border-border bg-surface p-5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <Link
                      href={`/authors/${comment.author.username}`}
                      className="flex items-center gap-2.5"
                    >
                      <Avatar
                        name={comment.author.name}
                        color={comment.author.avatarColor}
                        imageUrl={comment.author.avatarUrl}
                        size="sm"
                      />
                      <div>
                        <div className="text-sm font-semibold text-foreground">
                          {comment.author.name}
                        </div>
                        <div className="text-xs text-zinc-500">
                          {formatDate(comment.createdAt)}
                        </div>
                      </div>
                    </Link>

                    {canDelete ? (
                      <button
                        type="button"
                        onClick={() => handleDeleteComment(comment.id)}
                        title="Delete comment"
                        className="rounded-lg p-1.5 text-zinc-400 transition hover:bg-rose-500/10 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-zinc-700 dark:text-zinc-300">
                    {comment.content}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
