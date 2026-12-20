"use client";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="shell py-20 text-center">
      <h1 className="display text-3xl sm:text-4xl">This page did not load</h1>
      <p className="mt-3 text-lg text-muted">Please try again. If it keeps happening, call us.</p>
      <button type="button" onClick={reset} className="btn btn-primary mt-7">
        Try again
      </button>
    </div>
  );
}
