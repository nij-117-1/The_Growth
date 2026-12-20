// src/features/learning/resource-suggestor/lib/options.ts
/** Format choices for the Resource Suggestor. "any" lets the model mix formats. */
import type { FieldOption } from "@/features/learning/explainer/components/fields";

export const formatOptions: FieldOption[] = [
  { value: "any", label: "Any format (mix)" },
  { value: "video tutorials", label: "Video tutorials" },
  { value: "books", label: "Books" },
  { value: "online courses", label: "Online courses" },
  { value: "hands-on projects", label: "Hands-on projects" },
  { value: "articles and documentation", label: "Articles & docs" },
];
