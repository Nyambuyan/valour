"use client";

import { ErrorState } from "@/components/ui";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl items-center justify-center px-6">
      <ErrorState
        title="Something went wrong"
        description={error.message || "An unexpected application error occurred."}
        retryLabel="Try Again"
        onRetry={reset}
      />
    </main>
  );
}
