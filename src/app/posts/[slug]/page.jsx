import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Clock, Eye } from "lucide-react";
import { Avatar, formatDate } from "@/components/Avatar";
import { MarkdownRenderer } from "@/components/MarkdownRenderer";
import { PostEngagement } from "@/components/PostEngagement";
import { ViewTracker } from "@/components/ViewTracker";
import { getCurrentUser } from "@/lib/auth";
import { cloudinaryUrl } from "@/lib/images";
import { getPostBySlug, listCommentsForPost } from "@/lib/posts";

function PostSkeleton() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="h-8 w-40 animate-pulse rounded-full bg-surface-muted" />
      <div className="h-12 w-3/4 animate-pulse rounded-2xl bg-surface-muted" />
      <div className="h-64 w-full animate-pulse rounded-3xl bg-surface-muted" />
      <div className="space-y-3">
        <div className="h-5 w-full animate-pulse rounded bg-surface-muted" />
        <div className="h-5 w-5/6 animate-pulse rounded bg-surface-muted" />
        <div className="h-5 w-4/6 animate-pulse rounded bg-surface-muted" />
      </div>
    </div>
  );
}

async function PostDetail({
  params,
}) {
  const { slug } = await params;
  const currentUser = await getCurrentUser();
  const post = await getPostBySlug(slug, currentUser?.id ?? null);

  if (!post) {
    notFound();
  }

  const comments =
    post.status === "published" ? await listCommentsForPost(post.id) : [];
  const isAuthor = currentUser?.id === post.authorId;

  return (
    <article className="mx-auto max-w-3xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition hover:text-foreground dark:text-zinc-400"
        >
          <ArrowLeft className="h-4 w-4" />
          All stories
        </Link>

        {post.status === "draft" ? (
          <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
            Draft — only you can see this
          </span>
        ) : null}
      </div>

      {post.tags.length > 0 ? (
        <div className="mb-5 flex flex-wrap gap-x-4 gap-y-1">
          {post.tags.map((tag) => (
            <Link
              key={tag}
              href={`/?tag=${encodeURIComponent(tag)}`}
              className="text-sm font-medium text-accent hover:underline"
            >
              #{tag}
            </Link>
          ))}
        </div>
      ) : null}

      <h1 className="font-serif text-4xl font-medium leading-[1.06] tracking-tight text-foreground sm:text-6xl">
        {post.title}
      </h1>

      <p className="mt-6 max-w-2xl font-serif text-xl leading-relaxed text-zinc-600 sm:text-2xl dark:text-zinc-400">
        {post.excerpt}
      </p>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-y border-border py-5">
        <Link
          href={`/authors/${post.author.username}`}
          className="flex items-center gap-3 hover:opacity-85"
        >
          <Avatar
            name={post.author.name}
            color={post.author.avatarColor}
            imageUrl={post.author.avatarUrl}
            size="md"
          />
          <div>
            <div className="text-sm font-semibold text-foreground">
              {post.author.name}
            </div>
            <div className="text-xs text-zinc-500">
              {formatDate(post.publishedAt || post.createdAt)}
            </div>
          </div>
        </Link>

        <div className="flex items-center gap-4 text-xs text-zinc-500">
          <span className="inline-flex items-center gap-1">
            <Clock className="h-3.5 w-3.5" />
            {post.readingTime} min read
          </span>
          <span className="inline-flex items-center gap-1">
            <Eye className="h-3.5 w-3.5" />
            {post.views} views
          </span>
        </div>
      </div>

      {post.coverImage ? (
        <div className="my-10 overflow-hidden rounded-xl bg-surface-muted">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={cloudinaryUrl(post.coverImage, { width: 1600 })}
            alt={post.title}
            className="max-h-[28rem] w-full object-cover"
          />
        </div>
      ) : null}

      <div className="mt-10">
        <MarkdownRenderer content={post.content} />
      </div>

      {/* Author Bio Box */}
      <div className="mt-16 flex flex-col gap-4 rounded-xl bg-surface-muted p-6 sm:p-8 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar
            name={post.author.name}
            color={post.author.avatarColor}
            imageUrl={post.author.avatarUrl}
            size="lg"
          />
          <div>
            <div className="text-sm text-zinc-500">Written by</div>
            <Link
              href={`/authors/${post.author.username}`}
              className="font-serif text-2xl font-semibold text-foreground hover:text-accent"
            >
              {post.author.name}
            </Link>
            {post.author.bio ? (
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {post.author.bio}
              </p>
            ) : null}
          </div>
        </div>
        <Link
          href={`/authors/${post.author.username}`}
          className="shrink-0 rounded-full border border-foreground/30 px-4 py-2 text-center text-sm font-semibold text-foreground transition hover:bg-surface-muted"
        >
          More from author
        </Link>
      </div>

      {post.status === "published" && !isAuthor ? (
        <ViewTracker postId={post.id} />
      ) : null}

      <PostEngagement
        postId={post.id}
        postSlug={post.slug}
        isAuthor={isAuthor}
        isPublished={post.status === "published"}
        initialLikesCount={post.likesCount}
        initialIsLiked={post.isLiked}
        initialComments={comments}
        currentUser={currentUser}
      />
    </article>
  );
}

export default function PostPage(props) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense fallback={<PostSkeleton />}>
        <PostDetail params={props.params} />
      </Suspense>
    </div>
  );
}
