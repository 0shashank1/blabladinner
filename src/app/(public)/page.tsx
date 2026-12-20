import { SearchPill } from "@/components/patterns/search-pill";
import { NearYouRail } from "@/features/discovery/components/near-you-rail";

export default function Home() {
  return (
    <main className="container-content flex flex-col items-center py-16 sm:py-24">
      <div className="max-w-2xl text-center">
        <p className="type-subhead text-text-secondary mb-4">Home-cooked dinners, hosted nearby</p>
        <h1 className="type-display text-balance text-text">Find a table near you.</h1>
        <p className="type-body text-text-secondary mt-5 mx-auto max-w-xl">
          Discover dinners hosted by neighbours, see the full price before you book, and reserve a seat at the table.
        </p>
      </div>

      <div className="mt-10 w-full flex justify-center">
        <SearchPill />
      </div>

      <NearYouRail />
    </main>
  );
}
