/** The learner writes their own reply and has it checked. */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TextareaField } from "@/features/learning/explainer/components/fields";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { checkDraftAction } from "../actions/reply";
import { DRAFT_MAX } from "../lib/reply";
import { Phrase } from "./Phrase";

async function runCheck(input: { message: string; draft: string }) {
  const response = await checkDraftAction(input);
  if (!response.ok) throw new Error(response.error);
  return { ...response.data, draft: input.draft };
}

export function DraftChecker({ message }: { message: string }) {
  const [draft, setDraft] = useState("");
  const tool = useToolRequest({ run: runCheck });
  const check = tool.data && tool.data.draft === draft.trim() ? tool.data : null;

  return (
    <form
      className="space-y-3 rounded-lg border border-border p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (draft.trim() && !tool.isPending) tool.execute({ message, draft: draft.trim() });
      }}
    >
      <TextareaField
        label="Try your own reply"
        htmlFor="reply_draft"
        dir="auto"
        maxLength={DRAFT_MAX}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        hint="Sent with the message to an AI model. Mistakes are added to your review words."
      />
      <Button type="submit" variant="outline" className="h-11 md:h-9" disabled={!draft.trim() || tool.isPending}>
        {tool.isPending ? "Checking…" : "Check my reply"}
      </Button>
      {tool.error && (
        <p role="alert" className="text-sm text-destructive">
          {tool.error}
        </p>
      )}
      {check && (
        <div role="status" className="space-y-3 rounded-lg bg-muted/40 p-3">
          <p className="text-sm font-semibold">{check.fixes.length ? "Some things to change (AI-checked)" : "No mistakes found (AI-checked)"}</p>
          <p className="text-sm">{check.comment}</p>
          {check.fixes.length > 0 && (
            <>
              <ul className="space-y-2 text-sm">
                {check.fixes.map((fix, index) => (
                  <li key={index} className="break-words">
                    <del dir="auto">{fix.wrong}</del> → <strong dir="auto">{fix.right}</strong>
                    <span className="block text-muted-foreground">{fix.note}</span>
                  </li>
                ))}
              </ul>
              <Phrase text={check.corrected} reading={check.reading} meaning={check.meaning} language={check.targetLanguage} copy />
            </>
          )}
        </div>
      )}
    </form>
  );
}
