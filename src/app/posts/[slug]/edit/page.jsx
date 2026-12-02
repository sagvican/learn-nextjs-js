import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { PostEditor } from "@/components/PostEditor";
import { getCurrentUser } from "@/lib/auth";
import { getPostBySlug } from "@/lib/posts";

async function EditPostGate({
  params,
}) {
  const { slug } = await params;
  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/posts/${slug}/edit`)}`);
  }

  const post = await getPostBySlug(slug, user.id, false);
  if (!post) {
    notFound();
  }
  if (post.authorId !== user.id) {
    redirect(`/posts/${slug}`);
  }

  return <PostEditor initialPost={post} />;
}

export default function EditPostPage(props) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="mx-auto h-[36rem] max-w-4xl animate-pulse rounded-3xl bg-surface-muted" />
        }
      >
        <EditPostGate params={props.params} />
      </Suspense>
    </div>
  );
}
