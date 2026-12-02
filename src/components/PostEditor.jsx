"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Eye,
  ImagePlus,
  Loader2,
  PenLine,
  Save,
  Send,
  Trash2,
} from "lucide-react";
import { IMAGE_ACCEPT, IMAGE_FORMAT_LABEL, IMAGE_LIMITS, formatBytes, validateImageFile } from "@/lib/images";
import { uploadImage } from "@/lib/upload-client";
import { ImageUploader } from "./ImageUploader";
import { MarkdownRenderer } from "./MarkdownRenderer";

export function PostEditor({ initialPost }) {
  const router = useRouter();
  const isEditing = Boolean(initialPost);

  const [title, setTitle] = useState(initialPost?.title ?? "");
  const [excerpt, setExcerpt] = useState(initialPost?.excerpt ?? "");
  const [coverImage, setCoverImage] = useState(initialPost?.coverImage ?? "");
  const [tagsInput, setTagsInput] = useState(
    initialPost?.tags.join(", ") ?? "",
  );
  const [content, setContent] = useState(initialPost?.content ?? "");
  const [tab, setTab] = useState("write");
  const [submitting, setSubmitting] = useState(
    null,
  );
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState("");
  const [coverBusy, setCoverBusy] = useState(false);
  const [insertingImage, setInsertingImage] = useState(false);
  const textareaRef = useRef(null);
  const imageInputRef = useRef(null);
  const allowLeave = useRef(false);

  const uploading = coverBusy || insertingImage;
  const busy = submitting !== null || uploading;

  // Warn before closing the tab or navigating away with unsaved changes.
  const initialSnapshot = useRef(
    JSON.stringify([
      initialPost?.title ?? "",
      initialPost?.excerpt ?? "",
      initialPost?.coverImage ?? "",
      initialPost?.tags.join(", ") ?? "",
      initialPost?.content ?? "",
    ]),
  );
  const isDirty =
    JSON.stringify([title, excerpt, coverImage, tagsInput, content]) !==
    initialSnapshot.current;

  useEffect(() => {
    if (!isDirty) return;
    const onBeforeUnload = (event) => {
      if (allowLeave.current) return;
      event.preventDefault();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [isDirty]);

  async function handleInlineImage(file) {
    if (!file || insertingImage) return;
    const problem = validateImageFile(file, "inline");
    if (problem) {
      setError(problem);
      return;
    }

    setError("");
    setInsertingImage(true);
    try {
      const uploaded = await uploadImage(file, "inline");
      const alt = file.name
        .replace(/\.[^.]+$/, "")
        .replace(/[\[\]()_-]+/g, " ")
        .trim();
      const snippet = `\n\n![${alt}](${uploaded.url})\n\n`;

      const el = textareaRef.current;
      const start = el?.selectionStart ?? content.length;
      const end = el?.selectionEnd ?? content.length;
      const next = content.slice(0, start) + snippet + content.slice(end);
      setContent(next);

      // Put the caret right after the inserted image.
      requestAnimationFrame(() => {
        if (!el) return;
        const caret = start + snippet.length;
        el.focus();
        el.setSelectionRange(caret, caret);
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed.");
    } finally {
      setInsertingImage(false);
      if (imageInputRef.current) imageInputRef.current.value = "";
    }
  }

  const parsedTags = tagsInput
    .split(",")
    .map((t) =>
      t
        .trim()
        .toLowerCase()
        .replace(/^#/, "")
        .replace(/[^a-z0-9-\s]/g, "")
        .replace(/\s+/g, "-"),
    )
    .filter(Boolean)
    .slice(0, 6);

  async function handleSave(status) {
    setError("");
    setSubmitting(status);

    try {
      const url = isEditing
        ? `/api/posts/${initialPost.id}`
        : "/api/posts";
      const method = isEditing ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          excerpt,
          coverImage,
          tags: parsedTags,
          content,
          status,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to save post.");
        return;
      }

      allowLeave.current = true;
      if (status === "published") {
        router.push(`/posts/${data.post.slug}`);
      } else {
        router.push("/dashboard");
      }
      router.refresh();
    } catch {
      setError("Network error while saving post.");
    } finally {
      setSubmitting(null);
    }
  }

  async function handleDelete() {
    if (!initialPost) return;
    setError("");
    setSubmitting("delete");
    try {
      const res = await fetch(`/api/posts/${initialPost.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to delete post.");
        return;
      }
      allowLeave.current = true;
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Network error while deleting post.");
    } finally {
      setSubmitting(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-4xl font-medium text-foreground">
            {isEditing ? "Edit story" : "Write a new story"}
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Supports Markdown headings, bold/italic text, blockquotes, lists,
            code fences and images.
            {isDirty ? " · Unsaved changes" : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isEditing ? (
            confirmDelete ? (
              <div className="flex items-center gap-2 rounded-full border border-rose-500/40 bg-rose-500/10 px-3 py-1">
                <span className="text-xs font-medium text-rose-700 dark:text-rose-300">
                  Delete forever?
                </span>
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={submitting !== null}
                  className="rounded-full bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                >
                  {submitting === "delete" ? "Deleting..." : "Confirm"}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 text-xs text-zinc-600 hover:text-foreground dark:text-zinc-400"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-500/10"
              >
                <Trash2 className="h-4 w-4" />
                Delete
              </button>
            )
          ) : null}

          <button
            type="button"
            onClick={() => handleSave("draft")}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:bg-surface-muted disabled:opacity-50"
          >
            {submitting === "draft" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Save draft
          </button>

          <button
            type="button"
            onClick={() => handleSave("published")}
            disabled={busy}
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2 text-sm font-semibold text-on-accent transition hover:bg-accent-hover disabled:opacity-50"
          >
            {submitting === "published" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {initialPost?.status === "published" ? "Update" : "Publish"}
          </button>
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          {error}
        </div>
      ) : null}

      <div className="space-y-5 rounded-3xl border border-border bg-surface p-6 shadow-xs sm:p-8">
        <div>
          <label
            htmlFor="post-title"
            className="mb-1.5 block text-sm font-medium text-zinc-600 dark:text-zinc-400"
          >
            Title
          </label>
          <input
            id="post-title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="An evocative headline for your story..."
            className="w-full border-b border-border bg-transparent pb-3 font-serif text-3xl font-medium text-foreground outline-none transition placeholder:text-zinc-400 focus:border-accent sm:text-3xl"
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <span className="mb-1.5 block text-sm font-medium text-zinc-600 dark:text-zinc-400">
              Cover image <span className="font-normal">(optional)</span>
            </span>
            <ImageUploader
              kind="cover"
              value={coverImage}
              onChange={setCoverImage}
              onBusyChange={setCoverBusy}
              allowUrl
              disabled={submitting !== null}
            />
          </div>

          <div>
            <label
              htmlFor="post-tags"
              className="mb-1.5 block text-sm font-medium text-zinc-600 dark:text-zinc-400"
            >
              Tags (comma-separated, up to 6)
            </label>
            <input
              id="post-tags"
              type="text"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
              placeholder="nextjs, mongodb, engineering"
              className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent"
            />
            {parsedTags.length > 0 ? (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {parsedTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full bg-surface-muted px-2.5 py-0.5 text-xs font-medium text-accent"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            ) : null}
          </div>

        </div>

        <div>
          <label
            htmlFor="post-excerpt"
            className="mb-1.5 block text-sm font-medium text-zinc-600 dark:text-zinc-400"
          >
            Summary / Excerpt{" "}
            <span className="font-normal">(optional — auto-generated if empty)</span>
          </label>
          <textarea
            id="post-excerpt"
            rows={2}
            maxLength={260}
            value={excerpt}
            onChange={(e) => setExcerpt(e.target.value)}
            placeholder="A concise two-sentence teaser for the feed..."
            className="w-full resize-none rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-foreground outline-none transition focus:border-accent"
          />
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between border-b border-border pb-2">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setTab("write")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === "write"
                    ? "bg-accent text-on-accent"
                    : "text-zinc-600 hover:bg-surface-muted dark:text-zinc-400"
                }`}
              >
                <PenLine className="h-3.5 w-3.5" />
                Write
              </button>
              <button
                type="button"
                onClick={() => setTab("preview")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  tab === "preview"
                    ? "bg-accent text-on-accent"
                    : "text-zinc-600 hover:bg-surface-muted dark:text-zinc-400"
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                Preview
              </button>
            </div>
            <div className="flex items-center gap-3">
              {tab === "write" ? (
                <>
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    disabled={insertingImage || submitting !== null}
                    title={`${IMAGE_FORMAT_LABEL}, up to ${formatBytes(IMAGE_LIMITS.inline.maxBytes)}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-foreground transition hover:bg-surface-muted disabled:opacity-50"
                  >
                    {insertingImage ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5" />
                    )}
                    {insertingImage ? "Uploading..." : "Insert image"}
                  </button>
                  <input
                    ref={imageInputRef}
                    type="file"
                    accept={IMAGE_ACCEPT}
                    className="sr-only"
                    tabIndex={-1}
                    onChange={(e) => void handleInlineImage(e.target.files?.[0])}
                  />
                </>
              ) : null}
              <span className="text-xs text-zinc-500">
                {content.trim().split(/\s+/).filter(Boolean).length} words
              </span>
            </div>
          </div>

          {tab === "write" ? (
            <textarea
              ref={textareaRef}
              aria-label="Story content"
              rows={16}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={`## Start with a strong opening\n\nWrite your thoughts in Markdown. Use **bold**, *italic*, \`inline code\`, > blockquotes, or \`\`\` code blocks...`}
              className="w-full rounded-xl border border-border bg-background p-4 font-mono text-sm leading-7 text-foreground outline-none transition focus:border-accent"
            />
          ) : (
            <div className="min-h-[24rem] rounded-xl border border-border bg-background p-6">
              {content.trim() ? (
                <MarkdownRenderer content={content} />
              ) : (
                <p className="text-sm text-zinc-500">
                  Nothing to preview yet. Switch to Write to add content.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
