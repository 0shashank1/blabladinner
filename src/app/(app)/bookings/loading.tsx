import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return <main className="container-content py-10"><Skeleton className="h-10 w-48" /><Skeleton className="h-6 w-72 mt-4" /><div className="mt-8 space-y-4">{Array.from({length:3}).map((_,i)=><Skeleton key={i} className="h-28 w-full rounded-[var(--r-xl)]" />)}</div></main>;
}
