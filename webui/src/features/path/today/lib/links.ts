/** Links from a checkpoint to study tools. The target page only fills its form; nothing runs by itself. */
export function studyLinks(topic: string): { label: string; href: string }[] {
  // The receiving pages keep 200 characters at most.
  const q = encodeURIComponent(topic.trim().slice(0, 200));
  return [
    { label: "Explain this", href: "/chat/agents?agent=builtin-explain" },
    { label: "Make review questions", href: `/remember/memory-questions?topic=${q}` },
    { label: "Ask the tutor", href: `/learning/adaptive-tutor?topic=${q}` },
  ];
}
