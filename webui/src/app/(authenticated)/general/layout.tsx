import { AreaShell } from "@/components/layout/area-shell";

/**
 * General apps: search, diagrams, files and speech. They are not tied to one skill. The sidebar is the
 * Personal category, found from the address (AreaShell prefers the category over an area).
 *
 * Tablets and landscape phones (md to lg): the shared controls shrink to mouse sizes from `sm` or `md` up,
 * so keep 44px touch targets and 16px field text (smaller text makes iOS zoom on focus) here.
 */
const TOUCH_SIZES = [
  "md:max-lg:[&_textarea]:text-base",
  "md:max-lg:[&_input]:text-base",
  "md:max-lg:[&_select]:text-base",
  "md:max-lg:[&_input:not([type=checkbox],[type=radio],[type=range])]:min-h-11",
  "md:max-lg:[&_[data-slot=select-trigger]]:min-h-11",
  "md:max-lg:[&_[data-slot=button]:not([data-size^=icon])]:min-h-11",
  "md:max-lg:[&_[data-slot=button][data-size=icon-sm]]:size-11",
].join(" ");

export default function GeneralLayout({ children }: { children: React.ReactNode }) {
  return (
    <AreaShell>
      {/* `contents` keeps the wrapper out of layout: pages stay flex children of the area shell. */}
      <div className={`contents ${TOUCH_SIZES}`}>{children}</div>
    </AreaShell>
  );
}
