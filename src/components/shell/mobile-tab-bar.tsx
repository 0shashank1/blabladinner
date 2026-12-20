"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Compass, MessageSquare, UserRound, ChefHat } from "lucide-react";
import { useSession } from "@/components/providers/session-provider";

export function MobileTabBar() {
  const pathname = usePathname();
  const { session, mode } = useSession();
  const isHost = session?.user.roles.includes("HOST") && mode === "host";

  const items = [
    { href: "/", label: "Explore", icon: Compass, active: pathname === "/" || pathname.startsWith("/search") || pathname.startsWith("/dinners") },
    { href: "/bookings", label: "Bookings", icon: CalendarDays, active: pathname.startsWith("/bookings") },
    isHost
      ? { href: "/host", label: "Host", icon: ChefHat, active: pathname.startsWith("/host") }
      : { href: "/reviews", label: "Reviews", icon: MessageSquare, active: pathname.startsWith("/reviews") },
    { href: "/account", label: "Account", icon: UserRound, active: pathname.startsWith("/account") || pathname.startsWith("/login") || pathname.startsWith("/register") },
  ];

  return (
    <nav aria-label="Mobile" className="surface-glass hairline-t fixed inset-x-0 bottom-0 z-40 md:hidden">
      <div className="mx-auto grid max-w-lg grid-cols-4 px-2 pb-[max(8px,env(safe-area-inset-bottom))] pt-2">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.label} href={item.href} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-[12px] px-2 py-1 ${item.active ? "text-text" : "text-text-secondary"}`}>
              <Icon className="size-5" strokeWidth={1.5} />
              <span className="text-[11px] font-medium tracking-[-0.01em]">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
