import Link from "next/link";
import { Suspense } from "react";
import { Search, X } from "lucide-react";
import { EmptyState } from "@/components/Avatar";
import { PostCard } from "@/components/PostCard";
import { getCurrentUser } from "@/lib/auth";
import { listPublishedPosts } from "@/lib/posts";

function FeedSkeleton() {
  return (
    <div className="space-y-8">
      <div className="h-12 w-full animate-pulse rounded-2xl bg-surface-muted" />
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-80 animate-pulse rounded-2xl border border-border bg-surface"
          />
        ))}
      </div>
    </div>
  );
}

async function BlogFeed({
  searchParams,
}) {
  const resolved = await searchParams;
  const q = typeof resolved.q === "string" ? resolved.q.trim() : "";
  const tag = typeof resolved.tag === "string" ? resolved.tag.trim() : "";
  const pageNum =
    typeof resolved.page === "string" ? Math.max(1, Number(resolved.page) || 1) : 1;

  const currentUser = await getCurrentUser();
  const data = await listPublishedPosts({
    q: q || undefined,
    tag: tag || undefined,
    page: pageNum,
    limit: 7,
    viewerId: currentUser?.id ?? null,
  });

  const showFeatured = !q && !tag && pageNum === 1 && data.posts.length > 0;
  const featuredPost = showFeatured ? data.posts[0] : null;
  const gridPosts = showFeatured ? data.posts.slice(1) : data.posts;

  return (
    <div className="space-y-12">
      {/* Search & Filter Bar */}
      <div className="space-y-4">
        <form
          action="/"
          method="GET"
          className="flex flex-col gap-3 sm:flex-row"
        >
          {tag ? <input type="hidden" name="tag" value={tag} /> : null}
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Search stories by title or topic"
              className="w-full rounded-full border border-border bg-surface py-2.5 pr-4 pl-11 text-sm text-foreground outline-none transition focus:border-accent"
            />
          </div>
          <button
            type="submit"
            className="rounded-full bg-accent px-6 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
          >
            Search
          </button>
          {q || tag ? (
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-full border border-border bg-surface px-4 py-2.5 text-sm font-medium text-zinc-600 transition hover:bg-surface-muted hover:text-foreground dark:text-zinc-300"
            >
              <X className="h-4 w-4" />
              Clear
            </Link>
          ) : null}
        </form>

        {data.popularTags.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-sm text-zinc-500">Topics</span>
            <Link
              href={q ? `/?q=${encodeURIComponent(q)}` : "/"}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                !tag
                  ? "bg-foreground text-background"
                  : "border border-border bg-surface text-zinc-600 hover:bg-surface-muted dark:text-zinc-300"
              }`}
            >
              All
            </Link>
            {data.popularTags.map((item) => {
              const active = tag.toLowerCase() === item.tag.toLowerCase();
              const href = q
                ? `/?q=${encodeURIComponent(q)}&tag=${encodeURIComponent(item.tag)}`
                : `/?tag=${encodeURIComponent(item.tag)}`;
              return (
                <Link
                  key={item.tag}
                  href={href}
                  className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                    active
                      ? "bg-accent text-on-accent"
                      : "border border-border bg-surface text-zinc-600 hover:bg-surface-muted dark:text-zinc-300"
                  }`}
                >
                  {item.tag} <span className="opacity-60">{item.count}</span>
                </Link>
              );
            })}
          </div>
        ) : null}
      </div>

      {/* Active filter summary */}
      {q || tag ? (
        <div className="text-sm text-zinc-600 dark:text-zinc-400">
          Showing {data.total} {data.total === 1 ? "result" : "results"}
          {q ? (
            <>
              {" "}
              for <span className="font-semibold text-foreground">&ldquo;{q}&rdquo;</span>
            </>
          ) : null}
          {tag ? (
            <>
              {" "}
              in <span className="font-semibold text-accent">#{tag}</span>
            </>
          ) : null}
        </div>
      ) : null}

      {/* Posts */}
      {data.posts.length === 0 ? (
        <EmptyState
          title={q || tag ? "No stories match" : "No stories yet"}
          description={
            q || tag
              ? "Clear the search or pick another topic."
              : "Nothing has been published yet. Yours could be first."
          }
          action={
            <Link
              href={q || tag ? "/" : "/posts/new"}
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent hover:bg-accent-hover"
            >
              {q || tag ? "Show all stories" : "Write a story"}
            </Link>
          }
        />
      ) : (
        <>
          {featuredPost ? <PostCard post={featuredPost} featured /> : null}

          {gridPosts.length > 0 ? (
            <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
              {gridPosts.map((post) => (
                <PostCard key={post.id} post={post} />
              ))}
            </div>
          ) : null}

          {data.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-3 pt-4">
              {data.page > 1 ? (
                <Link
                  href={`/?${new URLSearchParams({
                    ...(q ? { q } : {}),
                    ...(tag ? { tag } : {}),
                    page: String(data.page - 1),
                  }).toString()}`}
                  className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-muted"
                >
                  Previous
                </Link>
              ) : null}
              <span className="text-sm text-zinc-500">
                Page {data.page} of {data.totalPages}
              </span>
              {data.page < data.totalPages ? (
                <Link
                  href={`/?${new URLSearchParams({
                    ...(q ? { q } : {}),
                    ...(tag ? { tag } : {}),
                    page: String(data.page + 1),
                  }).toString()}`}
                  className="rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground hover:bg-surface-muted"
                >
                  Next
                </Link>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

export default function HomePage(props) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
      {/* Editorial Hero */}
      <section className="settle mb-14 grid gap-8 border-b border-border pb-12 pt-6 lg:grid-cols-12 lg:items-end">
        <h1 className="font-serif text-5xl font-medium leading-[1.02] tracking-tight text-foreground sm:text-6xl lg:col-span-8 lg:text-7xl">
          Essays on software, data, and the craft of building it.
        </h1>
        <div className="lg:col-span-4">
          <p className="max-w-sm text-base leading-7 text-zinc-600 dark:text-zinc-400">
            Long reads from engineers and designers who write things down. Read
            what&apos;s here, or publish your own.
          </p>
          <Link
            href="/posts/new"
            className="mt-5 inline-flex items-center rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition hover:bg-accent-hover"
          >
            Write a story
          </Link>
        </div>
      </section>

      <Suspense fallback={<FeedSkeleton />}>
        <BlogFeed searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
