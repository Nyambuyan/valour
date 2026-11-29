import Link from "next/link";
import { STORE_ROUTES } from "@/constants";
import { EmptyState } from "@/components/ui";

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-2xl items-center justify-center px-6">
      <EmptyState
        title="404 — Page Not Found"
        description="The page you requested does not exist or has moved."
        action={
          <Link
            href={STORE_ROUTES.home}
            className="inline-flex h-10 items-center justify-center bg-neutral-950 px-5 text-xs font-medium tracking-wider text-white uppercase transition-colors hover:bg-neutral-800 dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
          >
            Return Home
          </Link>
        }
      />
    </main>
  );
}
