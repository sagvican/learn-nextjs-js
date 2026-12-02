import Link from "next/link";
import { Heart, MessageCircle } from "lucide-react";
import { cloudinaryUrl } from "@/lib/images";
import { Avatar, formatDate } from "./Avatar";

/** Typographic stand-in for posts without a cover image. */
function InitialCover({ title, tone }) {
  const initial = title.trim().charAt(0).toUpperCase() || "I";
  return (
    <div
      className={`flex h-full w-full items-center justify-center ${
        tone === "ink" ? "bg-white/5" : "bg-surface-muted"
      }`}
      aria-hidden="true"
    >
      <span
        className={`font-serif text-8xl leading-none font-medium ${
          tone === "ink" ? "text-on-ink/30" : "text-accent/40"
        }`}
      >
        {initial}
      </span>
    </div>
  );
}

function Stats({ post, light = false }) {
  return (
    <div
      className={`flex items-center gap-4 text-sm ${
        light ? "text-on-ink/70" : "text-zinc-500"
      }`}
    >
      <span className="inline-flex items-center gap-1.5">
        <Heart className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">Likes: </span>
        {post.likesCount}
      </span>
      <span className="inline-flex items-center gap-1.5">
        <MessageCircle className="h-4 w-4" aria-hidden="true" />
        <span className="sr-only">Comments: </span>
        {post.commentsCount}
      </span>
    </div>
  );
}

export function PostCard({
  post,
  featured = false,
}) {
  const date = formatDate(post.publishedAt || post.createdAt);

  if (featured) {
    return (
      <article className="group grid overflow-hidden rounded-2xl bg-ink-panel text-on-ink lg:grid-cols-12">
        <div className="flex flex-col justify-between gap-10 p-7 sm:p-10 lg:col-span-7">
          <div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-on-ink/70">
              <span className="font-medium text-on-ink">Latest story</span>
              {post.tags.slice(0, 3).map((tag) => (
                <Link
                  key={tag}
                  href={`/?tag=${encodeURIComponent(tag)}`}
                  className="hover:text-on-ink hover:underline"
                >
                  {tag}
                </Link>
              ))}
            </div>

            <h2 className="mt-5 font-serif text-4xl leading-[1.08] font-medium tracking-tight sm:text-5xl">
              <Link
                href={`/posts/${post.slug}`}
                className="after:absolute after:inset-0 hover:underline hover:decoration-1 hover:underline-offset-4"
              >
                {post.title}
              </Link>
            </h2>

            <p className="mt-5 line-clamp-3 max-w-xl font-serif text-lg leading-relaxed text-on-ink/80">
              {post.excerpt}
            </p>
          </div>

          <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
            <Link
              href={`/authors/${post.author.username}`}
              className="flex items-center gap-3"
            >
              <Avatar
                name={post.author.name}
                color={post.author.avatarColor}
                imageUrl={post.author.avatarUrl}
                size="md"
              />
              <span className="text-sm">
                <span className="block font-semibold">{post.author.name}</span>
                <span className="text-on-ink/70">
                  {date} · {post.readingTime} min read
                </span>
              </span>
            </Link>
            <Stats post={post} light />
          </div>
        </div>

        <div className="relative min-h-56 overflow-hidden lg:col-span-5">
          {post.coverImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={cloudinaryUrl(post.coverImage, { width: 1000 })}
              alt=""
              className="absolute inset-0 h-full w-full object-cover"
            />
          ) : (
            <div className="absolute inset-0">
              <InitialCover title={post.title} tone="ink" />
            </div>
          )}
        </div>
      </article>
    );
  }

  return (
    <article className="group relative flex flex-col border-t-2 border-foreground pt-5">
      <div className="mb-4 aspect-[3/2] overflow-hidden rounded-lg bg-surface-muted">
        {post.coverImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={cloudinaryUrl(post.coverImage, { width: 700 })}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          />
        ) : (
          <InitialCover title={post.title} tone="paper" />
        )}
      </div>

      {post.tags.length > 0 ? (
        <div className="mb-2 flex flex-wrap gap-x-3 text-sm font-medium text-accent">
          {post.tags.slice(0, 3).map((tag) => (
            <Link
              key={tag}
              href={`/?tag=${encodeURIComponent(tag)}`}
              className="relative z-10 hover:underline"
            >
              {tag}
            </Link>
          ))}
        </div>
      ) : null}

      <h3 className="font-serif text-2xl leading-snug font-semibold tracking-tight">
        <Link
          href={`/posts/${post.slug}`}
          className="after:absolute after:inset-0 group-hover:text-accent"
        >
          {post.title}
        </Link>
      </h3>

      <p className="mt-2 line-clamp-3 text-[0.9375rem] leading-6 text-zinc-600 dark:text-zinc-400">
        {post.excerpt}
      </p>

      <div className="relative z-10 mt-auto flex items-center justify-between gap-3 pt-5">
        <Link
          href={`/authors/${post.author.username}`}
          className="flex min-w-0 items-center gap-2.5"
        >
          <Avatar
            name={post.author.name}
            color={post.author.avatarColor}
            imageUrl={post.author.avatarUrl}
            size="sm"
          />
          <span className="min-w-0 text-sm">
            <span className="block truncate font-semibold text-foreground">
              {post.author.name}
            </span>
            <span className="text-zinc-500">{date}</span>
          </span>
        </Link>
        <Stats post={post} />
      </div>
    </article>
  );
}
