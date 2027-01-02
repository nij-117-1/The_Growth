// Adopted design (design-lab, 2026-12-30). Differs on purpose: the lesson form and result are the TutorPage design (see its header); the session list stays shared and is not changed here.
"use client";

/**
 * Adaptive Tutor page: an explanation adapted to the learner, with the saved
 * prompt templates as a second tab. Tutor Chat is a separate page.
 */
import { useSearchParams } from "next/navigation";
import { ToolTabsHub } from "@/features/learning/components/ToolTabsHub";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { TutorPage } from "./TutorPage";
import { PromptManagerPage } from "./PromptManagerPage";

export function AdaptiveTutorPage() {
  // A ?topic= link passes no saved session id, so the newest session opens and the topic fills its form.
  const linked = useSearchParams().get("topic") ? "main" : undefined;

  return (
    <ToolTabsHub
      basePath="/learn/adaptive-tutor"
      tabs={[
        {
          value: "adaptive",
          label: "Adaptive Tutor",
          content: (
            <ToolSessions toolId="learning.tutor.adaptive" label="lesson" initialSessionId={linked}>
              <TutorPage />
            </ToolSessions>
          ),
        },
        { value: "prompts", label: "Prompt Templates", content: <PromptManagerPage /> },
      ]}
    />
  );
}
