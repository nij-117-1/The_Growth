/** How each type of point looks. Colour is never the only signal: the type name is shown with it. */
import { KIND_LABEL, type NodeKind } from "../types";

export function kindColor(kind: NodeKind): string {
  return `var(--kind-${kind})`;
}

export function KindBadge({ kind }: { kind: NodeKind }) {
  const color = kindColor(kind);
  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
      <span className="size-2.5 rounded-full" style={{ backgroundColor: color }} aria-hidden />
      {KIND_LABEL[kind]}
    </span>
  );
}
