import { RequireAuth } from "@/components/auth/require-auth";

export default function ReserveLayout({ children }: { children: React.ReactNode }) {
  return <RequireAuth>{children}</RequireAuth>;
}
