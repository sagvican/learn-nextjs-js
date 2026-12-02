import { Suspense } from "react";
import { redirect } from "next/navigation";
import { PostEditor } from "@/components/PostEditor";
import { getCurrentUser } from "@/lib/auth";

async function NewPostGate() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/posts/new");
  }
  return <PostEditor />;
}

export default function NewPostPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="mx-auto h-[36rem] max-w-4xl animate-pulse rounded-3xl bg-surface-muted" />
        }
      >
        <NewPostGate />
      </Suspense>
    </div>
  );
}
