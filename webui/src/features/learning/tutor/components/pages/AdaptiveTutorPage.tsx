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
  // A ?topic= link skips the session list, so the filled form is what opens.
  const linked = useSearchParams().get("topic") ? "main" : undefined;

  return (
    <ToolTabsHub
      basePath="/learning/adaptive-tutor"
      tabs={[
        {
          value: "adaptive",
          label: "Adaptive Tutor",
          content: (
            <ToolSessions toolId="learning.tutor.adaptive" label="lesson" picker initialSessionId={linked}>
              <TutorPage />
            </ToolSessions>
          ),
        },
        { value: "prompts", label: "Prompt Templates", content: <PromptManagerPage /> },
      ]}
    />
  );
}
