export function SafetyNote() {
  return (
    <div role="alert" className="rounded-xl border border-ring bg-accent p-4 text-sm text-accent-foreground">
      <p className="font-semibold">You matter, and you don&apos;t have to handle this alone.</p>
      <p>If you or someone else may be in danger, please contact your local emergency services now, or a person you trust.</p>
    </div>
  );
}

export function PracticeLine({ children }: { children?: React.ReactNode }) {
  return (
    <p className="text-xs text-muted-foreground">
      This is practice, not therapy. If anyone is in danger, contact local emergency services or a trusted person. {children}
    </p>
  );
}
