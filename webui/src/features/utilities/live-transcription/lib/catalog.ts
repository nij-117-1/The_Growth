/**
 * Tool registry for Live Transcription.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { Mic } from "lucide-react";

export const liveTranscriptionTools: LearningTool[] = [
  {
    id: "live-transcription",
    title: "Live Transcription",
    shortTitle: "Live Transcription",
    description: "Record speech, see it transcribed as you talk, and turn the session into notes.",
    href: "/utilities/live-transcription",
    icon: Mic,
    accent: "from-red-500/15 to-rose-600/15 text-red-500",
  },
];
