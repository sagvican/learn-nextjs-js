import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";
import { safeNextPath } from "@/lib/validation";

async function LoginContent({
  searchParams,
}) {
  const user = await getCurrentUser();
  const params = await searchParams;
  const nextPath = safeNextPath(params.next);

  if (user) {
    redirect(nextPath);
  }

  return <AuthForm mode="login" nextPath={nextPath} />;
}

export default function LoginPage(props) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <Suspense
        fallback={
          <div className="mx-auto h-96 max-w-md animate-pulse rounded-3xl bg-surface-muted" />
        }
      >
        <LoginContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}
