import { Skeleton } from "@/components/ui/skeleton";
export default function Loading() {
  return <main className="container-content py-10"><Skeleton className="h-5 w-24" /><Skeleton className="h-12 w-80 mt-3" /><div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(320px,0.9fr)]"><Skeleton className="h-96 rounded-[var(--r-xl)]" /><Skeleton className="h-96 rounded-[var(--r-xl)]" /></div></main>;
}
