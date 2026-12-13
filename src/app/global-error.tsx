"use client";

export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  const digest =
    error instanceof Error && "digest" in error && typeof error.digest === "string"
      ? error.digest
      : null;

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center bg-white px-6 text-center font-sans text-zinc-900 antialiased dark:bg-zinc-950 dark:text-zinc-50">
        <title>Application Error</title>
        <h1 className="text-2xl font-semibold tracking-tight">
          Something went wrong
        </h1>
        <p className="mt-2 max-w-md text-sm text-zinc-600 dark:text-zinc-400">
          A critical error occurred. Please try again.
        </p>
        {digest ? (
          <p className="mt-2 font-mono text-xs text-zinc-500">
            Reference: {digest}
          </p>
        ) : null}
        <button
          type="button"
          onClick={() => retry()}
          className="mt-6 rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
        >
          Try again
        </button>
      </body>
    </html>
  );
}
