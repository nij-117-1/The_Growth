// src/features/tools/food-diary/components/ConsentNotice.tsx
/** Shown once, before any food is added. Says what is stored, what goes to the AI model, and how to delete it. */
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";

export function ConsentNotice({ busy, onAgree, error }: { busy: boolean; onAgree: () => void; error: string | null }) {
  return (
    <Card className="mx-auto max-w-2xl">
      <CardHeader>
        <CardTitle>Before you start</CardTitle>
        <CardDescription>This food diary keeps health-related information. Please read this first.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 text-sm">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong className="font-medium">What is stored:</strong> the meals and supplements you add, their estimated numbers, and your optional calorie target. Your photos are not stored.
          </li>
          <li>
            <strong className="font-medium">What goes to the AI model:</strong> the photo and text you send when you press Estimate, to produce the numbers. The estimate is sent back to you and saved only when you press Save.
          </li>
          <li>
            <strong className="font-medium">How good the numbers are:</strong> photo and typed estimates are rough. Only values read from a label are close to printed. Check them before you save.
          </li>
          <li>
            <strong className="font-medium">Not medical advice:</strong> this is general information. Talk to a clinician about diet, supplements, or any health condition.
          </li>
          <li>
            <strong className="font-medium">Your control:</strong> you can delete everything in the diary at any time from the bottom of this page.
          </li>
        </ul>
        {error ? (
          <p role="alert" className="text-destructive">
            {error}
          </p>
        ) : null}
      </CardContent>
      <CardFooter>
        <Button className="min-h-11 w-full lg:min-h-8 lg:w-auto" onClick={onAgree} disabled={busy}>
          {busy ? <span role="status">Saving…</span> : "I understand, start my diary"}
        </Button>
      </CardFooter>
    </Card>
  );
}
