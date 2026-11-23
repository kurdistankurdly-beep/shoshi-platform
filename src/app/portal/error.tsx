"use client";

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto mt-10 max-w-md rounded-3xl border-[3px] border-dashed border-orange bg-white p-8 text-center">
      <h1 className="text-2xl font-black">Something went wrong</h1>
      <p className="mt-2 text-ink-2">Nothing was lost. Try again, and if it keeps happening tell the office{error.digest ? ` (code ${error.digest})` : ""}.</p>
      <button onClick={reset} className="btn-o mt-5">Try again</button>
    </div>
  );
}
