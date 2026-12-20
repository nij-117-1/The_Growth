// src/features/practice/clarity-trainer/components/ClaritySample.tsx
/**
 * A fixed example shown before the first scenario, so a new user sees what a tighter answer looks
 * like. It is written by hand, not by the model.
 */

export function ClaritySample() {
  return (
    <div className="space-y-3 rounded-lg border border-border bg-muted/40 p-4 text-sm">
      <p className="font-semibold">Example</p>
      <p className="text-muted-foreground">
        Your manager asks why the release slipped by a week, and the client wants an answer today.
      </p>
      <div className="space-y-1">
        <p className="font-medium">Weaker answer (about 35 words)</p>
        <p className="italic text-muted-foreground">
          &ldquo;So, um, basically we ran into some issues with the testing, and, you know, it kind of took longer
          than we expected, and we&apos;re working on it, I think it should be sorted soon.&rdquo;
        </p>
      </div>
      <div className="space-y-1">
        <p className="font-medium">Tighter answer (about 30 words)</p>
        <p className="italic">
          &ldquo;The release slipped a week because a payment bug surfaced in testing. It&apos;s fixed and retested.
          We can ship Thursday, and I&apos;ll confirm with the client by 3pm.&rdquo;
        </p>
      </div>
    </div>
  );
}
