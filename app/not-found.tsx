import Link from "next/link";

export default function NotFound() {
  return (
    <main className="sheet-page">
      <section className="sheet">
        <h1>That page is not on the map</h1>
        <Link className="start-btn" href="/">Back to the start</Link>
      </section>
    </main>
  );
}
