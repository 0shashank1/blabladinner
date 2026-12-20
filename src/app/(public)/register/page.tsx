import { Suspense } from "react";
import { RegisterForm } from "@/components/auth/register-form";
import { Skeleton } from "@/components/ui/skeleton";

export default function RegisterPage() {
  return (
    <main className="container-content py-12 sm:py-16">
      <div className="mx-auto max-w-md">
        <h1 className="type-title-1 text-text">Create your account</h1>
        <p className="type-body text-text-secondary mt-3">Save dinners, book seats, and host when you’re ready.</p>
        <div className="mt-8">
          <Suspense fallback={<Skeleton className="h-80 w-full" />}>
            <RegisterForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
