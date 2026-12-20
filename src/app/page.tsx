import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <div className="min-h-screen bg-bg">
      <header className="surface-glass hairline-b sticky top-0 z-40">
        <div className="container-content flex h-16 items-center justify-between gap-4">
          <span className="type-headline tracking-[-0.02em]">BlaBlaDinner</span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" href="/login">
              Log in
            </Button>
          </div>
        </div>
      </header>
      <main className="container-content flex flex-col items-center py-16 sm:py-24">
        <div className="max-w-2xl text-center">
          <p className="type-subhead text-text-secondary mb-4">Home-cooked dinners, hosted nearby</p>
          <h1 className="type-display text-balance text-text">Find a table near you.</h1>
          <p className="type-body text-text-secondary mt-5 mx-auto max-w-xl">
            Discover dinners hosted by neighbours, see the full price before you book, and reserve a seat at the table.
          </p>
        </div>
        <div className="mt-10 w-full max-w-3xl rounded-pill border border-separator bg-surface p-2 shadow-[var(--shadow-2)]">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-center">
            <div className="rounded-pill px-5 py-3 hover:bg-bg-subtle transition-colors duration-[var(--dur-fast)]">
              <div className="type-footnote font-semibold text-text">Where</div>
              <div className="type-subhead text-text-secondary">Search a neighbourhood</div>
            </div>
            <div className="rounded-pill px-5 py-3 hover:bg-bg-subtle transition-colors duration-[var(--dur-fast)] sm:border-l sm:border-separator sm:rounded-none">
              <div className="type-footnote font-semibold text-text">When</div>
              <div className="type-subhead text-text-secondary">Add dates</div>
            </div>
            <div className="rounded-pill px-5 py-3 hover:bg-bg-subtle transition-colors duration-[var(--dur-fast)] sm:border-l sm:border-separator sm:rounded-none">
              <div className="type-footnote font-semibold text-text">Seats</div>
              <div className="type-subhead text-text-secondary">Add seats</div>
            </div>
            <div className="p-1">
              <Button className="w-full sm:w-auto" aria-label="Search dinners">
                Search
              </Button>
            </div>
          </div>
        </div>
        <section className="mt-20 w-full">
          <div className="flex items-end justify-between gap-4 mb-6">
            <h2 className="type-title-2 text-text">Dinners near you</h2>
            <p className="type-subhead text-text-secondary">Set a location to see nearby dinners.</p>
          </div>
          <div className="rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10 text-center">
            <p className="type-headline text-text">No location selected yet</p>
            <p className="type-body text-text-secondary mt-2 max-w-md mx-auto">
              Use the search pill to choose a neighbourhood. We will only use your location if you ask.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
