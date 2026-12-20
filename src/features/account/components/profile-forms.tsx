"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { components } from "@/lib/api/schema";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/components/ui/toast";
import { useSession } from "@/components/providers/session-provider";
import { messageForError } from "@/lib/api/errors";
import { parseProblem } from "@/lib/api/problem";
import { useGuestProfile, useLogoutEverywhere, useMyHostProfile, useSaveGuestProfile, useSaveMyHostProfile } from "../api";

type GuestProfile = components["schemas"]["GuestProfileResponse"];
type HostProfile = components["schemas"]["HostProfileResponse"];

function asList(value: string[]) {
  return value.join(", ");
}

function splitList(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function fieldError(errors: Record<string, string[]> | undefined, key: string) {
  return errors?.[key]?.[0];
}

function ProfileError({ message }: { message: string | null }) {
  if (!message) return null;
  return <p role="alert" className="type-subhead text-danger">{message}</p>;
}

export function GuestProfileSection() {
  const { data: profile, isLoading } = useGuestProfile();
  if (isLoading) return <div className="space-y-3"><Skeleton className="h-12" /><Skeleton className="h-24" /></div>;
  return <GuestProfileForm key={profile?.guestId ?? "guest-profile"} profile={profile ?? {}} />;
}

function GuestProfileForm({ profile }: { profile: GuestProfile }) {
  const { toast } = useToast();
  const save = useSaveGuestProfile();
  const [displayName, setDisplayName] = useState(profile.displayName ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [dietary, setDietary] = useState(asList(profile.dietaryPreferences ?? []));
  const [allergies, setAllergies] = useState(asList(profile.allergies ?? []));
  const [city, setCity] = useState(profile.homeBase?.city ?? "");
  const [region, setRegion] = useState(profile.homeBase?.region ?? "");
  const [countryCode, setCountryCode] = useState(profile.homeBase?.countryCode ?? "IN");
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]> | undefined>();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setErrors(undefined);
    try {
      await save.mutateAsync({
        displayName: displayName.trim(),
        bio: bio.trim(),
        dietaryPreferences: splitList(dietary),
        allergies: splitList(allergies),
        homeBase: { city: city.trim(), region: region.trim() || undefined, countryCode: countryCode.trim().toUpperCase() },
      });
      toast("Guest profile saved.", "success");
    } catch (cause) {
      const parsed = parseProblem(cause);
      setError(messageForError(parsed).message);
      setErrors(parsed.fieldErrors);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="guest-display-name" name="displayName" label="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} error={fieldError(errors, "displayName")} />
        <Field id="guest-country" name="countryCode" label="Country code" value={countryCode} onChange={(e) => setCountryCode(e.target.value.toUpperCase())} error={fieldError(errors, "homeBase.countryCode")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="guest-city" name="city" label="Home city" value={city} onChange={(e) => setCity(e.target.value)} error={fieldError(errors, "homeBase.city")} />
        <Field id="guest-region" name="region" label="Region (optional)" value={region} onChange={(e) => setRegion(e.target.value)} />
      </div>
      <label className="block">
        <span className="type-subhead font-medium text-text">Bio</span>
        <div className="mt-2"><Textarea id="guest-bio" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell hosts a little about yourself" aria-describedby={fieldError(errors, "bio") ? "guest-bio-error" : undefined} /></div>
        {fieldError(errors, "bio") ? <p id="guest-bio-error" role="status" className="type-footnote text-danger mt-1">{fieldError(errors, "bio")}</p> : null}
      </label>
      <Field id="guest-dietary" name="dietaryPreferences" label="Dietary preferences" hint="Separate with commas." value={dietary} onChange={(e) => setDietary(e.target.value)} />
      <Field id="guest-allergies" name="allergies" label="Allergies" hint="Separate with commas." value={allergies} onChange={(e) => setAllergies(e.target.value)} />
      <ProfileError message={error} />
      <Button type="submit" variant="secondary" loading={save.isPending}>Save guest profile</Button>
    </form>
  );
}

export function HostProfileSection() {
  const { data: profile, isLoading } = useMyHostProfile();
  if (isLoading) return <div className="space-y-3"><Skeleton className="h-12" /><Skeleton className="h-24" /></div>;
  return <HostProfileForm key={profile?.hostId ?? "host-profile"} profile={profile ?? {}} />;
}

function HostProfileForm({ profile }: { profile: HostProfile }) {
  const { toast } = useToast();
  const save = useSaveMyHostProfile();
  const [displayName, setDisplayName] = useState(profile.displayName ?? "");
  const [bio, setBio] = useState(profile.bio ?? "");
  const [cuisines, setCuisines] = useState(asList(profile.cuisines ?? []));
  const [languages, setLanguages] = useState(asList(profile.languages ?? []));
  const [city, setCity] = useState(profile.homeBase?.city ?? "");
  const [region, setRegion] = useState(profile.homeBase?.region ?? "");
  const [countryCode, setCountryCode] = useState(profile.homeBase?.countryCode ?? "IN");
  const [error, setError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]> | undefined>();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setErrors(undefined);
    try {
      await save.mutateAsync({
        displayName: displayName.trim(),
        bio: bio.trim(),
        cuisines: splitList(cuisines),
        languages: splitList(languages),
        homeBase: { city: city.trim(), region: region.trim() || undefined, countryCode: countryCode.trim().toUpperCase() },
      });
      toast("Host profile saved.", "success");
    } catch (cause) {
      const parsed = parseProblem(cause);
      setError(messageForError(parsed).message);
      setErrors(parsed.fieldErrors);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="host-display-name" name="displayName" label="Display name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} error={fieldError(errors, "displayName")} />
        <Field id="host-country" name="countryCode" label="Country code" value={countryCode} onChange={(e) => setCountryCode(e.target.value.toUpperCase())} error={fieldError(errors, "homeBase.countryCode")} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="host-city" name="city" label="Home city" value={city} onChange={(e) => setCity(e.target.value)} error={fieldError(errors, "homeBase.city")} />
        <Field id="host-region" name="region" label="Region (optional)" value={region} onChange={(e) => setRegion(e.target.value)} />
      </div>
      <label className="block">
        <span className="type-subhead font-medium text-text">Bio</span>
        <div className="mt-2"><Textarea id="host-bio" value={bio} onChange={(e) => setBio(e.target.value)} placeholder="Tell guests about your table" aria-describedby={fieldError(errors, "bio") ? "host-bio-error" : undefined} /></div>
        {fieldError(errors, "bio") ? <p id="host-bio-error" role="status" className="type-footnote text-danger mt-1">{fieldError(errors, "bio")}</p> : null}
      </label>
      <Field id="host-cuisines" name="cuisines" label="Cuisines" hint="Separate with commas." value={cuisines} onChange={(e) => setCuisines(e.target.value)} />
      <Field id="host-languages" name="languages" label="Languages" hint="Separate with commas." value={languages} onChange={(e) => setLanguages(e.target.value)} />
      {profile.verificationStatus ? <p className="type-footnote text-text-secondary">Verification: {profile.verificationStatus.toLowerCase()}</p> : null}
      <ProfileError message={error} />
      <Button type="submit" variant="secondary" loading={save.isPending}>Save host profile</Button>
    </form>
  );
}

export function SecuritySection() {
  const { session } = useSession();
  const router = useRouter();
  const { toast } = useToast();
  const logoutEverywhere = useLogoutEverywhere();
  const [error, setError] = useState<string | null>(null);

  async function signOutEverywhere() {
    setError(null);
    try {
      await logoutEverywhere.mutateAsync();
      toast("Signed out everywhere.", "success");
      router.push("/login");
    } catch (cause) {
      setError(messageForError(parseProblem(cause)).message);
    }
  }

  return (
    <div className="space-y-5">
      <div className="rounded-[var(--r-lg)] bg-bg-subtle px-4 py-4">
        <p className="type-footnote text-text-secondary">This session</p>
        <p className="type-body text-text mt-1">{session?.user.email ?? "Signed out"}</p>
        <p className="type-subhead text-text-secondary mt-1">Access token expires {session?.expiresAt ? new Date(session.expiresAt).toLocaleString("en-IN") : "soon"}</p>
      </div>
      <Alert variant="info" title="Password changes aren’t available yet" description="The API doesn’t expose a password change operation." />
      <ProfileError message={error} />
      <Button variant="secondary" loading={logoutEverywhere.isPending} onClick={() => void signOutEverywhere()}>Sign out everywhere</Button>
    </div>
  );
}
