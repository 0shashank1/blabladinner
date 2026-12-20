"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession } from "@/components/providers/session-provider";
import { Skeleton } from "@/components/ui/skeleton";

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { session, loading } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && !session) {
      router.replace(`/login?next=${encodeURIComponent(pathname || "/")}`);
    }
  }, [loading, session, router, pathname]);

  if (loading || !session) {
    return (
      <main className="container-content py-10">
        <Skeleton className="h-10 w-48 mb-4" />
        <Skeleton className="h-24 w-full max-w-xl" />
      </main>
    );
  }

  return <>{children}</>;
}
