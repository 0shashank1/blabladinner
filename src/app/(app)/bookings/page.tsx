export default function BookingsPage() {
  return (
    <main className="container-content py-10">
      <h1 className="type-title-1 text-text">Bookings</h1>
      <p className="type-body text-text-secondary mt-3 max-w-2xl">Your upcoming and past dinner bookings will appear here.</p>
      <div className="mt-8 rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10">
        <p className="type-headline text-text">No bookings yet</p>
        <p className="type-body text-text-secondary mt-2">When you reserve a seat, you’ll see the details here.</p>
      </div>
    </main>
  );
}
