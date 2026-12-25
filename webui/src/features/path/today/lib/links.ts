/** Links from a checkpoint to study tools. The target page only fills its form; nothing runs by itself. */
export function studyLinks(topic: string): { label: string; href: string }[] {
  // The receiving pages keep 200 characters at most.
  const q = encodeURIComponent(topic.trim().slice(0, 200));
  return [
    { label: "Explain this", href: `/learning/explainer?tool=explain&topic=${q}` },
    { label: "Make review questions", href: `/learning/memory-questions?topic=${q}` },
    { label: "Ask the tutor", href: `/learning/adaptive-tutor?topic=${q}` },
  ];
}
