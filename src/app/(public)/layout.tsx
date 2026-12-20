import { AppShell } from "@/components/shell/app-shell";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
