/**
 * Shared page layout from section 3.1 of DESIGN_STANDARD.md. Only the "stage" type
 * (one focused activity) is built so far. The header and content share one container, and the side
 * panel moves beside the activity when the container (not the window) is wide enough.
 */
import type { ReactNode } from "react";

interface FeaturePageProps {
  /** Title block. */
  header: ReactNode;
  children: ReactNode;
  /** Side panel: tips, history or the next actions. Without it the activity is centred alone. */
  aside?: ReactNode;
  asideLabel?: string;
}

export function FeaturePage({ header, children, aside, asideLabel }: FeaturePageProps) {
  return (
    <div className="@container w-full">
      <div className={aside ? "mx-auto w-full max-w-[77.5rem] space-y-4" : "mx-auto w-full max-w-4xl space-y-4"}>
        {header}
        {aside ? (
          <div className="grid items-start gap-6 @4xl:grid-cols-[minmax(0,1fr)_20rem]">
            <div className="min-w-0 space-y-4">{children}</div>
            <aside aria-label={asideLabel} className="min-w-0 space-y-4">
              {aside}
            </aside>
          </div>
        ) : (
          <div className="space-y-4">{children}</div>
        )}
      </div>
    </div>
  );
}
