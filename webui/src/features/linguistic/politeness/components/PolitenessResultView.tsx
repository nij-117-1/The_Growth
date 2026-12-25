"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Phrase } from "@/features/linguistic/reply/components/Phrase";
import { AUDIENCES, type Politeness } from "../lib/politeness";

export function PolitenessResultView({ result, targetLanguage }: { result: Politeness; targetLanguage: string }) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">AI-generated. Customs differ between places and workplaces.</p>
      <p className="max-w-[65ch]">{result.overview}</p>
      {AUDIENCES.map(([key, label]) => {
        const version = result[key];
        return (
          <Card key={key} className="min-w-0">
            <CardContent className="min-w-0 space-y-2 p-4">
              <h2 className="text-sm font-semibold">{label}</h2>
              <Phrase text={version.text} reading={version.reading} meaning={version.meaning} language={targetLanguage} save copy />
              <p className="text-sm">
                <strong>What changes: </strong>
                {version.changes}
              </p>
              <p className="text-sm text-muted-foreground">
                <strong>Rude or odd when: </strong>
                {version.rudeWhen}
              </p>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
