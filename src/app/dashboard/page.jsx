import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DashboardClient } from "@/components/DashboardClient";
import { getCurrentUser } from "@/lib/auth";
import { listPostsByAuthor } from "@/lib/posts";

async function DashboardContent() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/dashboard");
  }
  const posts = await listPostsByAuthor(user.id);
  return <DashboardClient initialUser={user} initialPosts={posts} />;
}

export default function DashboardPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Suspense
        fallback={
          <div className="space-y-6">
            <div className="h-32 animate-pulse rounded-3xl bg-surface-muted" />
            <div className="h-64 animate-pulse rounded-3xl bg-surface-muted" />
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </div>
  );
}
