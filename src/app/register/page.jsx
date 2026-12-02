import { Suspense } from "react";
import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";

async function RegisterContent() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/dashboard");
  }
  return <AuthForm mode="register" nextPath="/dashboard" />;
}

export default function RegisterPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
      <Suspense
        fallback={
          <div className="mx-auto h-[32rem] max-w-md animate-pulse rounded-3xl bg-surface-muted" />
        }
      >
        <RegisterContent />
      </Suspense>
    </div>
  );
}
