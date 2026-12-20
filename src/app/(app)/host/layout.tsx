"use client";
import { useSession } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";

export default function HostLayout({ children }: { children: React.ReactNode }) {
  const { session } = useSession();
  if (!session?.user.roles.includes("HOST")) {
    return (
      <main className="container-content py-10">
        <div className="max-w-xl rounded-[var(--r-xl)] border border-separator bg-surface p-6">
          <h1 className="type-title-2 text-text">Host access</h1>
          <p className="type-body text-text-secondary mt-2">You need a host profile to use this area.</p>
          <div className="mt-5"><Button href="/become-a-host">Become a host</Button></div>
        </div>
      </main>
    );
  }
  return <>{children}</>;
}
