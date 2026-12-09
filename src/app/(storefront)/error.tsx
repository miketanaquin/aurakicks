"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="shell section empty">
      <h1>That page couldn’t load.</h1>
      <p>Try again in a moment.</p>
      <button className="button dark" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
