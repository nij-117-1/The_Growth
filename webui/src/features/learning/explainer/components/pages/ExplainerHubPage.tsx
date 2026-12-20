"use client";

/** One Explain page: the explainers are tabs, ordered from quickest to deepest. */
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { ToolTabsHub } from "@/features/learning/components/ToolTabsHub";
import { ExplainToolPage } from "./ExplainToolPage";
import { FeynmanToolPage } from "./FeynmanToolPage";
import { AtozToolPage } from "./AtozToolPage";
import { AtozPointerToolPage } from "./AtozPointerToolPage";
import { SocraticToolPage } from "./SocraticToolPage";

export function ExplainerHubPage() {
  return (
    <ToolTabsHub
      basePath="/learning/explainer"
      tabs={[
        {
          value: "explain",
          label: "Quick Explain",
          content: (
            <ToolSessions toolId="learning.explainer.explain" label="explanation" picker>
              <ExplainToolPage />
            </ToolSessions>
          ),
        },
        {
          value: "feynman",
          label: "Feynman (Simple)",
          content: (
            <ToolSessions toolId="learning.explainer.feynman" label="explanation" picker>
              <FeynmanToolPage />
            </ToolSessions>
          ),
        },
        {
          value: "atoz",
          label: "A-to-Z Tutorial",
          content: (
            <ToolSessions toolId="learning.explainer.atoz" label="tutorial" picker>
              <AtozToolPage />
            </ToolSessions>
          ),
        },
        {
          value: "atozpointer",
          label: "A-to-Z Roadmap",
          content: (
            <ToolSessions toolId="learning.explainer.atozpointer" label="roadmap" picker>
              <AtozPointerToolPage />
            </ToolSessions>
          ),
        },
        {
          value: "socratic",
          label: "Socratic",
          content: (
            <ToolSessions toolId="learning.explainer.socratic" label="dialogue" picker>
              <SocraticToolPage />
            </ToolSessions>
          ),
        },
      ]}
    />
  );
}
