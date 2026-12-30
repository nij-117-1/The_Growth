"use client";
// Adopted design (design-lab, 2026-12-30). Differs on purpose: setup is one step with time and thinking time folded into a summary; a progress line shows your average beside the AI's; empty takes list shows tappable real examples.
/**
 * Extempore: speak on a topic you choose or one the AI gives, hear it back, rate yourself, and
 * compare with an AI rating. Your saved stories are one tab; sending a story here starts a take.
 */
import { useId, useState } from "react";
import { StoryBank } from "../../story-bank/components/StoryBank";
import type { Story } from "../../story-bank/lib/schema";
import type { Topic } from "../lib/take";
import { Practise } from "./Practise";
import { storyTopic } from "./TopicStep";

type Tab = "practise" | "stories";
const TABS: { id: Tab; label: string }[] = [
  { id: "practise", label: "Practise" },
  { id: "stories", label: "My stories" },
];

interface Props {
  owner: string;
  initialStories: Story[];
}

export function Extempore({ owner, initialStories }: Props) {
  const uid = useId();
  const [tab, setTab] = useState<Tab>("practise");
  const [stories, setStories] = useState(initialStories);
  const [topic, setTopic] = useState<Topic | null>(null);
  const [jump, setJump] = useState(0);

  /** If the story being practised is deleted, drop it as the topic and return to the topic step. */
  const changeStories = (next: Story[]) => {
    setStories(next);
    if (topic?.source === "story" && !next.some((story) => story.id === topic.storyId)) {
      setTopic(null);
      setJump((count) => count + 1);
    }
  };

  return (
    <div className="space-y-5">
      <div role="tablist" aria-label="Extempore sections" className="flex gap-1 border-b">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            id={`${uid}-${item.id}-tab`}
            aria-selected={tab === item.id}
            aria-controls={`${uid}-${item.id}-panel`}
            onClick={() => setTab(item.id)}
            className={`-mb-px min-h-11 border-b-2 px-4 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring ${tab === item.id ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {item.label}
            {item.id === "stories" && <span className="ml-1.5 text-xs font-normal text-muted-foreground">{stories.length}</span>}
          </button>
        ))}
      </div>

      {/* Both panels stay mounted, so a take being recorded is not lost when switching tabs. */}
      <div role="tabpanel" id={`${uid}-practise-panel`} aria-labelledby={`${uid}-practise-tab`} hidden={tab !== "practise"}>
        <Practise owner={owner} stories={stories} topic={topic} onTopic={setTopic} jump={jump} />
      </div>
      <div role="tabpanel" id={`${uid}-stories-panel`} aria-labelledby={`${uid}-stories-tab`} hidden={tab !== "stories"}>
        <StoryBank
          initial={initialStories}
          onChange={changeStories}
          onPractise={(story) => {
            setTopic(storyTopic(story));
            setJump((count) => count + 1);
            setTab("practise");
          }}
        />
      </div>
    </div>
  );
}
