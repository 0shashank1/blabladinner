"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, Moon, Sun, UserRound } from "lucide-react";
import { useTheme } from "next-themes";
import { useSyncExternalStore } from "react";
import { IconButton } from "@/components/ui/icon-button";
import { useSession } from "@/components/providers/session-provider";
import { logout } from "@/lib/auth/client";
import { copy } from "@/content/copy";
import { SegmentedControl } from "@/components/ui/segmented-control";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";

const emptySubscribe = () => () => {};

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(emptySubscribe, () => true, () => false);
  const { session, mode, setMode } = useSession();

  const onLogout = async () => {
    await logout(session?.accessToken);
    router.push("/");
    router.refresh();
  };

  const nav = (
    <nav aria-label="Primary" className="hidden md:flex items-center gap-5 text-[0.9375rem] text-text-secondary">
      <Link href="/search" className={pathname.startsWith("/search") ? "text-text" : "hover:text-text"}>Explore</Link>
      {session ? <Link href="/bookings" className={pathname.startsWith("/bookings") ? "text-text" : "hover:text-text"}>Bookings</Link> : null}
      {session?.user.roles.includes("HOST") ? <Link href="/host" className={pathname.startsWith("/host") ? "text-text" : "hover:text-text"}>Host</Link> : null}
    </nav>
  );

  return (
    <header className="surface-glass hairline-b sticky top-0 z-40">
      <div className="container-content flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" className="type-headline tracking-[-0.02em] text-text">{copy.brand}</Link>
          {nav}
        </div>

        <div className="flex items-center gap-2">
          <Link href={session?.user.roles.includes("HOST") ? (mode === "host" ? "/host" : "/") : "/become-a-host"} className="hidden sm:inline-flex type-subhead text-text hover:bg-bg-subtle rounded-pill px-3 py-2 transition-colors">
            {session?.user.roles.includes("HOST") ? (mode === "host" ? copy.nav.switchToGuest : copy.nav.switchToHosting) : copy.nav.becomeHost}
          </Link>

          <IconButton
            label="Toggle theme"
            icon={mounted && resolvedTheme === "dark" ? <Sun className="size-5" strokeWidth={1.5} /> : <Moon className="size-5" strokeWidth={1.5} />}
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          />

          <DropdownMenu.Root>
            <DropdownMenu.Trigger asChild>
              <button className="inline-flex h-11 items-center gap-2 rounded-pill border border-separator bg-surface pl-3 pr-2 hover:shadow-[var(--shadow-1)] transition-shadow" aria-label="Account menu">
                <Menu className="size-4 text-text" strokeWidth={1.5} />
                <span className="inline-flex size-8 items-center justify-center rounded-full bg-bg-subtle text-text-secondary">
                  <UserRound className="size-4" strokeWidth={1.5} />
                </span>
              </button>
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <DropdownMenu.Content align="end" sideOffset={10} className="z-50 min-w-[240px] rounded-[20px] border border-separator bg-surface p-2 shadow-[var(--shadow-2)]">
                {session ? (
                  <>
                    <div className="px-3 py-3">
                      <div className="type-subhead font-medium text-text truncate">{session.user.email}</div>
                      <div className="type-footnote text-text-secondary mt-0.5">{session.user.roles.join(" · ").toLowerCase()}</div>
                    </div>
                    <DropdownMenu.Separator className="my-1 h-px bg-separator" />
                    <MenuLink href="/account" label="Account" />
                    <MenuLink href="/bookings" label="Bookings" />
                    <MenuLink href="/reviews" label="Reviews" />
                    {session.user.roles.includes("HOST") ? <MenuLink href="/host" label="Host dashboard" /> : <MenuLink href="/become-a-host" label="Become a host" />}
                    {session.user.roles.includes("ADMIN") ? <MenuLink href="/admin" label="Admin tools" /> : null}
                    {session.user.roles.includes("HOST") ? (
                      <div className="px-3 py-2">
                        <div className="type-footnote text-text-secondary mb-2">Mode</div>
                        <SegmentedControl
                          ariaLabel="Switch mode"
                          value={mode}
                          onChange={setMode}
                          options={[{ value: "guest", label: "Guest" }, { value: "host", label: "Host" }]}
                        />
                      </div>
                    ) : null}
                    <DropdownMenu.Separator className="my-1 h-px bg-separator" />
                    <DropdownMenu.Item className="outline-none">
                      <button onClick={onLogout} className="flex w-full rounded-[12px] px-3 py-3 type-subhead text-text hover:bg-bg-subtle text-left">Log out</button>
                    </DropdownMenu.Item>
                  </>
                ) : (
                  <>
                    <MenuLink href="/login" label="Log in" />
                    <MenuLink href="/register" label="Sign up" />
                    <DropdownMenu.Separator className="my-1 h-px bg-separator" />
                    <MenuLink href="/search" label="Explore dinners" />
                  </>
                )}
              </DropdownMenu.Content>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </div>
    </header>
  );
}

function MenuLink({ href, label }: { href: string; label: string }) {
  return (
    <DropdownMenu.Item asChild className="outline-none">
      <Link href={href} className="flex rounded-[12px] px-3 py-3 type-subhead text-text hover:bg-bg-subtle">
        {label}
      </Link>
    </DropdownMenu.Item>
  );
}
