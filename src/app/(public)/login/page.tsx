import { Suspense } from "react";
import { LoginForm } from "@/components/auth/login-form";
import { Skeleton } from "@/components/ui/skeleton";

export default function LoginPage() {
  return (
    <main className="container-content py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <h1 className="type-title-1 text-text">Log in</h1>
        <p className="type-body text-text-secondary mt-3">Welcome back. Pick up where you left off.</p>
        <div className="mt-8">
          <Suspense fallback={<Skeleton className="h-64 w-full" />}>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
