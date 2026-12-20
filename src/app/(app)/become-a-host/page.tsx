"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/components/providers/session-provider";
import { useHostProfile, useSaveHostProfile } from "@/features/host/api";
import { refreshSession } from "@/lib/auth/client";
import { parseProblem } from "@/lib/api/problem";
import { messageForError } from "@/lib/api/errors";
import type { components } from "@/lib/api/schema";

export default function BecomeHostPage() {
  const { session } = useSession();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [granted, setGranted] = useState(false);
  const isHost = session?.user.roles.includes("HOST") ?? false;

  return (
    <main className="container-content py-10">
      <div className="max-w-2xl">
        <h1 className="type-title-1 text-text">Become a host</h1>
        <p className="type-body text-text-secondary mt-3">
          Host home-cooked dinners, set your menu, and welcome guests to your table.
        </p>
        <div className="mt-8 rounded-[var(--r-xl)] border border-separator bg-surface p-6">
          <p className="type-headline text-text">{isHost ? "You’re ready to host" : "Ready to host?"}</p>
          <p className="type-body text-text-secondary mt-2">
            {isHost
              ? "Add a short introduction so guests know who they’re meeting. You can change it later in your dashboard."
              : "We’ll add the host role to your account. You can switch back to guest any time."}
          </p>
          {error ? <p className="type-subhead text-danger mt-4">{error}</p> : null}
          {!isHost ? (
            <div className="mt-6">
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
                    setGranted(true);
                  } catch (cause) {
                    setError(messageForError(parseProblem(cause)).message);
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                Become a host
              </Button>
            </div>
          ) : null}
          {isHost ? <HostOnboarding showSuccess={granted} /> : null}
        </div>
      </div>
    </main>
  );
}

function HostOnboarding({ showSuccess }: { showSuccess: boolean }) {
  const { data: profile, isLoading } = useHostProfile();
  const save = useSaveHostProfile();
  const [displayName, setDisplayName] = useState(profile?.displayName ?? "");
  const [bio, setBio] = useState(profile?.bio ?? "");
  const [cuisines, setCuisines] = useState((profile?.cuisines ?? []).join(", "));
  const [languages, setLanguages] = useState((profile?.languages ?? []).join(", "));
  const [city, setCity] = useState(profile?.homeBase?.city ?? "");
  const [countryCode, setCountryCode] = useState(profile?.homeBase?.countryCode ?? "IN");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return <div className="mt-6 space-y-3"><Skeleton className="h-12" /><Skeleton className="h-24" /></div>;
  }

  return (
    <div className="mt-6">
      {showSuccess ? <p className="type-subhead text-success mb-4">Host role added.</p> : null}
      <div className="space-y-4">
        <label className="block"><span className="type-footnote text-text-secondary">Display name</span>
          <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" />
        </label>
        <label className="block"><span className="type-footnote text-text-secondary">Bio</span>
          <div className="mt-2"><Textarea value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell guests about your table" /></div>
        </label>
        <label className="block"><span className="type-footnote text-text-secondary">Cuisines (comma separated)</span>
          <input value={cuisines} onChange={(e) => setCuisines(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" />
        </label>
        <label className="block"><span className="type-footnote text-text-secondary">Languages (comma separated)</span>
          <input value={languages} onChange={(e) => setLanguages(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><span className="type-footnote text-text-secondary">City</span>
            <input value={city} onChange={(e) => setCity(e.target.value)} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" />
          </label>
          <label className="block"><span className="type-footnote text-text-secondary">Country code</span>
            <input value={countryCode} onChange={(e) => setCountryCode(e.target.value.toUpperCase())} className="mt-2 min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4" />
          </label>
        </div>
        {notice ? <p className="type-subhead text-success">{notice}</p> : null}
        {error ? <p className="type-subhead text-danger">{error}</p> : null}
        <div className="flex flex-wrap gap-3">
          <Button
            loading={save.isPending}
            onClick={async () => {
              setNotice(null);
              setError(null);
              try {
                const body: components["schemas"]["HostProfileRequest"] = {
                  displayName,
                  bio,
                  cuisines: splitList(cuisines),
                  languages: splitList(languages),
                  homeBase: city ? { city, countryCode } : undefined,
                };
                await save.mutateAsync(body);
                setNotice("Profile saved.");
              } catch (cause) {
                setError(messageForError(parseProblem(cause)).message);
              }
            }}
          >
            Save profile
          </Button>
          <Button variant="secondary" href="/host">Go to host dashboard</Button>
        </div>
      </div>
    </div>
  );
}

function splitList(value: string) {
  return value.split(",").map((s) => s.trim()).filter(Boolean);
}
