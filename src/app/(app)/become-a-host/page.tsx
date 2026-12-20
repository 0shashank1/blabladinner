"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useSession } from "@/components/providers/session-provider";
import { refreshSession } from "@/lib/auth/client";

export default function BecomeHostPage() {
  const { session } = useSession();
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isHost = session?.user.roles.includes("HOST");

  return (
    <main className="container-content py-10">
      <div className="max-w-2xl">
        <h1 className="type-title-1 text-text">Become a host</h1>
        <p className="type-body text-text-secondary mt-3">
          Host home-cooked dinners, set your menu, and welcome guests to your table.
        </p>
        <div className="mt-8 rounded-[var(--r-xl)] border border-separator bg-surface p-6">
          <p className="type-headline text-text">{isHost ? "You already host on BlaBlaDinner" : "Ready to host?"}</p>
          <p className="type-body text-text-secondary mt-2">
            {isHost ? "Go to your host dashboard to create menus and dinners." : "We’ll add the host role to your account. You can switch back to guest any time."}
          </p>
          {error ? <p className="type-subhead text-danger mt-4">{error}</p> : null}
          <div className="mt-6">
            {isHost ? (
              <Button href="/host">Go to host dashboard</Button>
            ) : (
              <Button
                loading={loading}
                onClick={async () => {
                  setLoading(true);
                  setError(null);
                  try {
                    const res = await fetch("/api/me/roles/host", { method: "POST" });
                    const data = await res.json().catch(() => null);
                    if (!res.ok) throw data;
                    await refreshSession();
                    router.push("/host");
                    router.refresh();
                  } catch {
                    setError("Could not enable hosting right now. Try again.");
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                Become a host
              </Button>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
