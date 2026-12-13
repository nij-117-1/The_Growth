/**
 * Loading state for authenticated pages. Spinner stops for reduced-motion users;
 * the text carries the state.
 */
import { Loader2 } from "lucide-react";

export default function AuthenticatedLoading() {
  return (
    <div role="status" aria-live="polite" className="flex min-h-[60dvh] items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="size-10 animate-spin text-primary motion-reduce:animate-none" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">Loading...</p>
      </div>
    </div>
  );
}
