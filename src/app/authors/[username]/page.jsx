import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { Avatar, EmptyState, formatDate } from "@/components/Avatar";
import { PostCard } from "@/components/PostCard";
import { getCurrentUser, toPublicUser } from "@/lib/auth";
import { usersCollection } from "@/lib/mongodb";
import { listPublishedPosts } from "@/lib/posts";

async function AuthorContent({
  params,
}) {
  const { username } = await params;
  const usersCol = await usersCollection();
  const userDoc = await usersCol.findOne({ username: username.toLowerCase() });
  if (!userDoc) {
    notFound();
  }

  const author = toPublicUser(userDoc, false);
  const viewer = await getCurrentUser();
  const { posts } = await listPublishedPosts({
    authorId: author.id,
    limit: 24,
    viewerId: viewer?.id ?? null,
  });

  return (
    <div className="space-y-10">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-zinc-600 transition hover:text-foreground dark:text-zinc-400"
      >
        <ArrowLeft className="h-4 w-4" />
        All stories
      </Link>

      <div className="flex flex-col gap-5 border-b border-border pb-10 sm:flex-row sm:items-center">
        <Avatar
          name={author.name}
          color={author.avatarColor}
          imageUrl={author.avatarUrl}
          size="lg"
        />
        <div className="space-y-1.5">
          <h1 className="font-serif text-5xl font-medium tracking-tight text-foreground">
            {author.name}
          </h1>
          <p className="text-sm text-zinc-500">
            @{author.username} · Joined {formatDate(author.createdAt)} ·{" "}
            {posts.length} published {posts.length === 1 ? "story" : "stories"}
          </p>
          {author.bio ? (
            <p className="max-w-2xl pt-1 text-sm leading-6 text-zinc-600 dark:text-zinc-300">
              {author.bio}
            </p>
          ) : null}
        </div>
      </div>

      {posts.length === 0 ? (
        <EmptyState
          title="No published stories yet"
          description={`${author.name} hasn't published any public stories yet.`}
        />
      ) : (
        <div className="grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function AuthorPage(props) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="h-36 animate-pulse rounded-3xl bg-surface-muted" />
            <div className="grid gap-6 md:grid-cols-3">
              {[1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="h-72 animate-pulse rounded-2xl bg-surface-muted"
                />
              ))}
            </div>
          </div>
        }
      >
        <AuthorContent params={props.params} />
      </Suspense>
    </div>
  );
}
