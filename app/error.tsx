"use client";

export default function ErrorPage({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="sheet-page">
      <section className="sheet">
        <h1>Something went wrong</h1>
        <p>{error.message || "Please try again."}</p>
        <button type="button" className="start-btn" onClick={reset}>Try again</button>
      </section>
    </main>
  );
}
