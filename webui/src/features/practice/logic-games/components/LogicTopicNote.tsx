"use client";

/**
 * Shows the topic and level that a subskill session sets (docs/v3.2: a subskill's name is the topic, and
 * its stage is the difficulty). The server takes the same values, so this is only for the person to see.
 * Shows nothing for a skill-only or General session.
 */
import { useSessions } from "@/features/sessions/components/tool-sessions";
import { placeLevel, placeSubskillName } from "@/features/sessions/lib/session-place";

const LEVEL_TEXT = { easy: "Easy", normal: "Normal", hard: "Hard", expert: "Expert" } as const;

export function LogicTopicNote() {
  const sessions = useSessions();
  const place = sessions?.active.place ?? null;
  const options = sessions?.places ?? [];
  const topic = placeSubskillName(place, options);
  if (!topic) return null;
  const level = placeLevel(place, options);
  return (
    <p className="rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-sm">
      <span className="font-medium">Topic: {topic}</span>
      <span className="text-muted-foreground"> · set by this subskill{level ? `, stage ${LEVEL_TEXT[level]}` : ""}</span>
    </p>
  );
}
