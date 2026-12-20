"use client";

/** One Explain page: the quick explainers are tabs, ordered from quickest to deepest. No saved sessions: ask and get an answer. */
import { ToolTabsHub } from "@/features/learning/components/ToolTabsHub";
import { ExplainToolPage } from "./ExplainToolPage";
import { FeynmanToolPage } from "./FeynmanToolPage";
import { SocraticToolPage } from "./SocraticToolPage";
import { ConceptualBridgePage } from "@/features/learning/conceptual-bridge/components/pages/ConceptualBridgePage";

export function ExplainerHubPage() {
  return (
    <ToolTabsHub
      basePath="/learning/explainer"
      tabs={[
        { value: "explain", label: "Quick Explain", content: <ExplainToolPage /> },
        { value: "feynman", label: "Feynman (Simple)", content: <FeynmanToolPage /> },
        { value: "socratic", label: "Socratic", content: <SocraticToolPage /> },
        { value: "conceptual-bridge", label: "Conceptual Bridge", content: <ConceptualBridgePage /> },
      ]}
    />
  );
}
