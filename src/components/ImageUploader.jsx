"use client";

import {
  useRef,
  useState,
} from "react";
import { ImagePlus, Link2, Loader2, Trash2, UploadCloud, X } from "lucide-react";
import {
  IMAGE_ACCEPT,
  IMAGE_FORMAT_LABEL,
  IMAGE_LIMITS,
  cloudinaryUrl,
  formatBytes,
  validateImageFile,
} from "@/lib/images";
import { uploadImage } from "@/lib/upload-client";
import { validateCoverImage } from "@/lib/validation";

export function ImageUploader({
  kind,
  value,
  onChange,
  onBusyChange,
  allowUrl = false,
  disabled = false,
}) {
  const inputRef = useRef(null);
  const abortRef = useRef(null);
  const [progress, setProgress] = useState(null);
  const [error, setError] = useState("");
  const [dragging, setDragging] = useState(false);
  const [urlMode, setUrlMode] = useState(false);
  const [urlDraft, setUrlDraft] = useState("");

  const uploading = progress !== null;
  const limit = formatBytes(IMAGE_LIMITS[kind].maxBytes);
  const isAvatar = kind === "avatar";

  async function handleFile(file) {
    if (!file || disabled || uploading) return;

    const problem = validateImageFile(file, kind);
    if (problem) {
      setError(problem);
      return;
    }

    setError("");
    setProgress(0);
    onBusyChange?.(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const uploaded = await uploadImage(file, kind, {
        onProgress: setProgress,
        signal: controller.signal,
      });
      onChange(uploaded.url);
    } catch (err) {
      if (!(err instanceof DOMException && err.name === "AbortError")) {
        setError(err instanceof Error ? err.message : "Upload failed.");
      }
    } finally {
      abortRef.current = null;
      setProgress(null);
      onBusyChange?.(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function openPicker() {
    if (!disabled && !uploading) inputRef.current?.click();
  }

  function onDrop(e) {
    e.preventDefault();
    setDragging(false);
    void handleFile(e.dataTransfer.files?.[0]);
  }

  function onZoneKey(e) {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      openPicker();
    }
  }

  function applyUrl() {
    const url = urlDraft.trim();
    if (!url || !validateCoverImage(url)) {
      setError("Enter a valid http(s) image URL.");
      return;
    }
    setError("");
    onChange(url);
    setUrlDraft("");
    setUrlMode(false);
  }

  const progressBar = uploading ? (
    <div className="flex items-center gap-3 text-sm text-zinc-600 dark:text-zinc-400">
      <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" />
      <div
        className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-muted"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress ?? 0}
        aria-label="Upload progress"
      >
        <div
          className="h-full rounded-full bg-accent transition-[width] duration-150"
          style={{ width: `${progress}%` }}
        />
      </div>
      <span className="w-9 text-right tabular-nums">{progress}%</span>
      <button
        type="button"
        onClick={() => abortRef.current?.abort()}
        className="rounded-full p-1 hover:bg-surface-muted hover:text-foreground"
        aria-label="Cancel upload"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  ) : null;

  const hiddenInput = (
    <input
      ref={inputRef}
      type="file"
      accept={IMAGE_ACCEPT}
      className="sr-only"
      tabIndex={-1}
      onChange={(e) => void handleFile(e.target.files?.[0])}
    />
  );

  const errorMessage = (
    <p aria-live="polite" className="min-h-0">
      {error ? (
        <span role="alert" className="block text-xs text-rose-600 dark:text-rose-400">
          {error}
        </span>
      ) : null}
    </p>
  );

  const hint = (
    <p className="text-xs text-zinc-500">
      {IMAGE_FORMAT_LABEL} · up to {limit}
    </p>
  );

  /* ---------- Avatar layout: round preview + buttons ---------- */
  if (isAvatar) {
    return (
      <div className="space-y-2">
        <div className="flex items-center gap-4">
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border border-border bg-surface-muted">
            {value ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cloudinaryUrl(value, { width: 160, height: 160, crop: "fill" })}
                alt="Current avatar"
                className="h-full w-full object-cover"
              />
            ) : (
              <ImagePlus
                className="absolute inset-0 m-auto h-7 w-7 text-zinc-400"
                aria-hidden="true"
              />
            )}
          </div>
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={openPicker}
                disabled={disabled || uploading}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 py-1.5 text-xs font-semibold text-foreground transition hover:bg-surface-muted disabled:opacity-50"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                {value ? "Replace photo" : "Upload photo"}
              </button>
              {value ? (
                <button
                  type="button"
                  onClick={() => onChange("")}
                  disabled={disabled || uploading}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border px-3.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-500/10 disabled:opacity-50 dark:text-rose-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </button>
              ) : null}
            </div>
            {hint}
          </div>
        </div>
        {progressBar}
        {errorMessage}
        {hiddenInput}
      </div>
    );
  }

  /* ---------- Cover layout: drop zone / preview ---------- */
  return (
    <div className="space-y-2">
      {value ? (
        <div className="group relative overflow-hidden rounded-xl border border-border bg-surface-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cloudinaryUrl(value, { width: 1000 })}
            alt="Cover preview"
            className="aspect-[16/9] w-full object-cover"
          />
          <div className="absolute inset-x-0 bottom-0 flex flex-wrap justify-end gap-2 bg-gradient-to-t from-black/70 to-transparent p-3 pt-10">
            <button
              type="button"
              onClick={openPicker}
              disabled={disabled || uploading}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-white disabled:opacity-50"
            >
              <UploadCloud className="h-3.5 w-3.5" />
              Replace
            </button>
            <button
              type="button"
              onClick={() => onChange("")}
              disabled={disabled || uploading}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove
            </button>
          </div>
        </div>
      ) : (
        <div
          role="button"
          tabIndex={disabled ? -1 : 0}
          aria-disabled={disabled || uploading}
          aria-label="Upload cover image"
          onClick={openPicker}
          onKeyDown={onZoneKey}
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
            dragging
              ? "border-accent bg-accent/10"
              : "border-border bg-background hover:border-accent/60 hover:bg-surface-muted"
          } ${disabled ? "cursor-not-allowed opacity-60" : ""}`}
        >
          <UploadCloud className="h-7 w-7 text-accent" aria-hidden="true" />
          <p className="text-sm font-medium text-foreground">
            Drop an image here, or <span className="text-accent underline">browse</span>
          </p>
          {hint}
        </div>
      )}

      {progressBar}
      {errorMessage}

      {allowUrl ? (
        urlMode ? (
          <div className="flex gap-2">
            <input
              type="url"
              value={urlDraft}
              onChange={(e) => setUrlDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyUrl();
                }
              }}
              placeholder="https://images.example.com/photo.jpg"
              aria-label="Cover image URL"
              className="min-w-0 flex-1 rounded-xl border border-border bg-background px-3.5 py-2 text-sm text-foreground outline-none transition focus:border-accent"
            />
            <button
              type="button"
              onClick={applyUrl}
              className="rounded-full bg-accent px-4 py-2 text-xs font-semibold text-on-accent hover:bg-accent-hover"
            >
              Use URL
            </button>
            <button
              type="button"
              onClick={() => {
                setUrlMode(false);
                setError("");
              }}
              className="rounded-full px-3 py-2 text-xs text-zinc-600 hover:text-foreground dark:text-zinc-400"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setUrlMode(true)}
            disabled={disabled || uploading}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 transition hover:text-foreground disabled:opacity-50 dark:text-zinc-400"
          >
            <Link2 className="h-3.5 w-3.5" />
            Use an image URL instead
          </button>
        )
      ) : null}

      {hiddenInput}
    </div>
  );
}
