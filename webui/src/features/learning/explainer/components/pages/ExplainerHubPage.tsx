"use client";

/**
 * One Explain page: the quick explainers are tabs, ordered from quickest to deepest. Every tool is
 * a conversation with its own saved sessions (ToolSessions). A ?session= link (from My Sessions)
 * opens that session on the active tab.
 */
import { useSearchParams } from "next/navigation";
import { ToolTabsHub } from "@/features/learning/components/ToolTabsHub";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { ExplainToolPage } from "./ExplainToolPage";
import { FeynmanToolPage } from "./FeynmanToolPage";
import { SocraticToolPage } from "./SocraticToolPage";
import { ConceptualBridgePage } from "@/features/learning/conceptual-bridge/components/pages/ConceptualBridgePage";

/** Session ids are short tokens. Anything else is ignored, so the tab opens its session list. */
const SESSION_ID = /^[A-Za-z0-9_-]{1,40}$/;

export function ExplainerHubPage() {
  const params = useSearchParams();
  const raw = params.get("session");
  // A ?topic= link skips the session list, so the filled form is what opens.
  const sessionId = raw && SESSION_ID.test(raw) ? raw : params.get("topic") ? "main" : undefined;

  return (
    <ToolTabsHub
      basePath="/learning/explainer"
      tabs={[
        {
          value: "explain",
          label: "Quick Explain",
          content: (
            <ToolSessions toolId="learning.explainer.explain" label="conversation" picker initialSessionId={sessionId}>
              <ExplainToolPage />
            </ToolSessions>
          ),
        },
        {
          value: "feynman",
          label: "Feynman",
          content: (
            <ToolSessions toolId="learning.explainer.feynman" label="conversation" picker initialSessionId={sessionId}>
              <FeynmanToolPage />
            </ToolSessions>
          ),
        },
        {
          value: "socratic",
          label: "Socratic",
          content: (
            <ToolSessions toolId="learning.explainer.socratic" label="conversation" picker initialSessionId={sessionId}>
              <SocraticToolPage />
            </ToolSessions>
          ),
        },
        {
          value: "conceptual-bridge",
          label: "Conceptual Bridge",
          content: (
            <ToolSessions toolId="learning.conceptual-bridge" label="conversation" picker initialSessionId={sessionId}>
              <ConceptualBridgePage />
            </ToolSessions>
          ),
        },
      ]}
    />
  );
}
