import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Strictly at the top level, completely outside of experimental
  allowedDevOrigins: [
    '10.35.151.101', 
    '10.42.0.168', 
    'localhost', 
    '0.0.0.0',
    "10.43.29.183",
    'kapil.207-148-10-192.nip.io',
    '192.168.100.226',
    '10.43.112.134',
    'code-server-8010.10.35.151.98.nip.io',
    'pankaj-code-8010.10.35.151.98.nip.io',
  ],

  // Load the tracing packages from node_modules instead of bundling them, so
  // their exporter timers and OTLP transport run as they do in plain Node.
  serverExternalPackages: [
    "pdfjs-dist",
    "@mastra/observability",
    "@mastra/otel-exporter",
    "@opentelemetry/sdk-trace-base",
    "@opentelemetry/sdk-logs",
    "@opentelemetry/exporter-trace-otlp-proto",
    "@opentelemetry/exporter-logs-otlp-proto",
    "@nvidia/openshell-sdk",
  ],

  // Old Next Topic Suggestor URL. The query string is passed through to the new path.
  async redirects() {
    return [
      {
        source: "/learning/next-topic-suggestor",
        destination: "/learning/topic-suggestions",
        permanent: true,
      },
      // Utilities moved from /tools to /utilities. Old links, bookmarks, and saved boards keep working.
      { source: "/tools/web-search/:path*", destination: "/utilities/web-search/:path*", permanent: true },
      { source: "/tools/diagram/:path*", destination: "/utilities/diagram/:path*", permanent: true },
      { source: "/tools/vision/:path*", destination: "/utilities/vision/:path*", permanent: true },
      { source: "/tools/charts/:path*", destination: "/utilities/charts/:path*", permanent: true },
      { source: "/tools/markdown-viewer/:path*", destination: "/utilities/markdown-viewer/:path*", permanent: true },
      { source: "/tools/live-transcription/:path*", destination: "/utilities/live-transcription/:path*", permanent: true },
      { source: "/tools/text-to-speech/:path*", destination: "/utilities/text-to-speech/:path*", permanent: true },
      { source: "/tools/ai-detector/:path*", destination: "/utilities/ai-detector/:path*", permanent: true },
      { source: "/tools/rss/:path*", destination: "/utilities/rss/:path*", permanent: true },
      // Communicate apps moved under /communicate. Old links, bookmarks, and saved boards keep working.
      { source: "/practice/clarity-trainer/:path*", destination: "/communicate/clarity-trainer/:path*", permanent: true },
      { source: "/practice/extempore/:path*", destination: "/communicate/extempore/:path*", permanent: true },
      { source: "/people/hard-talk/:path*", destination: "/communicate/hard-talk/:path*", permanent: true },
      { source: "/practice/confidence-builder/:path*", destination: "/communicate/confidence-builder/:path*", permanent: true },
      { source: "/practice/debate/:path*", destination: "/communicate/debate/:path*", permanent: true },
      { source: "/practice/negotiation/:path*", destination: "/communicate/negotiation/:path*", permanent: true },
      { source: "/practice/executive-eq/:path*", destination: "/communicate/executive-eq/:path*", permanent: true },
      { source: "/practice/joke-coach/:path*", destination: "/communicate/joke-coach/:path*", permanent: true },
      { source: "/practice/flattery-trainer/:path*", destination: "/communicate/flattery-trainer/:path*", permanent: true },
      { source: "/gym/feel/talk/:path*", destination: "/communicate/everyday-talk/:path*", permanent: true },
      { source: "/path/situations/:path*", destination: "/communicate/real-situations/:path*", permanent: true },
      { source: "/chat/rooms/:path*", destination: "/communicate/chat-rooms/:path*", permanent: true },
      // Test yourself apps moved under /test-yourself. Old links, bookmarks, and saved boards keep working.
      { source: "/practice/mcq/:path*", destination: "/test-yourself/mcq/:path*", permanent: true },
      { source: "/practice/grader/:path*", destination: "/test-yourself/grader/:path*", permanent: true },
      { source: "/practice/theoretical/:path*", destination: "/test-yourself/theoretical/:path*", permanent: true },
      { source: "/practice/expert-answer/:path*", destination: "/test-yourself/expert-answer/:path*", permanent: true },
      { source: "/practice/solve-mcq/:path*", destination: "/test-yourself/solve-mcq/:path*", permanent: true },
      { source: "/path/mastery/:path*", destination: "/test-yourself/mastery/:path*", permanent: true },
      { source: "/path/scores/:path*", destination: "/test-yourself/scores/:path*", permanent: true },
      { source: "/gym/check/:path*", destination: "/test-yourself/brain-check-in/:path*", permanent: true },
      { source: "/learning/challenges/:path*", destination: "/test-yourself/challenges/:path*", permanent: true },
      // Organise apps moved under /organise, and Wellbeing apps under /wellbeing. Old links, bookmarks, and saved boards keep working.
      { source: "/notes/:path*", destination: "/organise/notes/:path*", permanent: true },
      { source: "/growth/review/:path*", destination: "/organise/review/:path*", permanent: true },
      { source: "/growth/log/:path*", destination: "/organise/log/:path*", permanent: true },
      { source: "/tools/trip-checklist/:path*", destination: "/organise/trip-checklist/:path*", permanent: true },
      { source: "/people/promises/:path*", destination: "/organise/promises/:path*", permanent: true },
      { source: "/practice/practice-log/:path*", destination: "/organise/practice-log/:path*", permanent: true },
      { source: "/gym/feel/:path*", destination: "/wellbeing/feel/:path*", permanent: true },
      { source: "/body/:path*", destination: "/wellbeing/body/:path*", permanent: true },
      { source: "/learning/motivation/:path*", destination: "/wellbeing/motivation/:path*", permanent: true },
      { source: "/tools/food-diary/:path*", destination: "/wellbeing/food-diary/:path*", permanent: true },
      { source: "/tools/nutrition/:path*", destination: "/wellbeing/nutrition/:path*", permanent: true },
      { source: "/tools/ingredients/:path*", destination: "/wellbeing/ingredients/:path*", permanent: true },
      { source: "/tools/recipe-finder/:path*", destination: "/wellbeing/recipe-finder/:path*", permanent: true },
      { source: "/practice/martial-arts/:path*", destination: "/wellbeing/martial-arts/:path*", permanent: true },
      // Learn apps moved under /learn, and the Margin Reader too. Old links, bookmarks, and saved boards keep working.
      { source: "/learning/roadmap/:path*", destination: "/learn/roadmap/:path*", permanent: true },
      { source: "/learning/adaptive-tutor/:path*", destination: "/learn/adaptive-tutor/:path*", permanent: true },
      { source: "/learning/key-points/:path*", destination: "/learn/key-points/:path*", permanent: true },
      { source: "/learning/course-builder/:path*", destination: "/learn/course-builder/:path*", permanent: true },
      { source: "/learning/knowledge-map/:path*", destination: "/learn/knowledge-map/:path*", permanent: true },
      { source: "/learning/how-to-be-1-percent/:path*", destination: "/learn/how-to-be-1-percent/:path*", permanent: true },
      { source: "/learning/topic-of-the-day/:path*", destination: "/learn/topic-of-the-day/:path*", permanent: true },
      { source: "/learning/resource-suggestor/:path*", destination: "/learn/resource-suggestor/:path*", permanent: true },
      { source: "/learning/trends/:path*", destination: "/learn/trends/:path*", permanent: true },
      { source: "/learning/arxiv/:path*", destination: "/learn/arxiv/:path*", permanent: true },
      { source: "/learning/topic-suggestions/:path*", destination: "/learn/topic-suggestions/:path*", permanent: true },
      { source: "/learning/pareto-topics/:path*", destination: "/learn/pareto-topics/:path*", permanent: true },
      { source: "/learning/tasks/:path*", destination: "/learn/tasks/:path*", permanent: true },
      { source: "/learning/milestones/:path*", destination: "/learn/milestones/:path*", permanent: true },
      { source: "/reader/:path*", destination: "/learn/reader/:path*", permanent: true },
      // Create apps moved under /create. Old links, bookmarks, and saved boards keep working.
      { source: "/gym/create/:path*", destination: "/create/:path*", permanent: true },
      { source: "/gym/studio/:path*", destination: "/create/studio/:path*", permanent: true },
      { source: "/learning/story-sayer/:path*", destination: "/create/story-sayer/:path*", permanent: true },
      { source: "/practice/daily-task/:path*", destination: "/create/daily-task/:path*", permanent: true },
      { source: "/practice/visual-feedback/:path*", destination: "/create/visual-feedback/:path*", permanent: true },
      // Remember apps moved under /remember, and Work apps under /work. Old links, bookmarks, and saved boards keep working.
      { source: "/gym/memory/:path*", destination: "/remember/memory/:path*", permanent: true },
      { source: "/learning/memory-revision/:path*", destination: "/remember/memory-revision/:path*", permanent: true },
      { source: "/learning/memory-helper/:path*", destination: "/remember/memory-helper/:path*", permanent: true },
      { source: "/learning/memory-questions/:path*", destination: "/remember/memory-questions/:path*", permanent: true },
      { source: "/learning/memory-quiz/:path*", destination: "/remember/memory-quiz/:path*", permanent: true },
      { source: "/career/:path*", destination: "/work/career/:path*", permanent: true },
      { source: "/practice/interview/:path*", destination: "/work/interview/:path*", permanent: true },
      { source: "/learning/projects/:path*", destination: "/work/projects/:path*", permanent: true },
      // Think apps moved under /think. Old links, bookmarks, and saved boards keep working.
      { source: "/gym/think/:path*", destination: "/think/:path*", permanent: true },
      { source: "/gym/session/:path*", destination: "/think/session/:path*", permanent: true },
      { source: "/practice/puzzle/:path*", destination: "/think/puzzle/:path*", permanent: true },
      { source: "/practice/riddle/:path*", destination: "/think/riddle/:path*", permanent: true },
      { source: "/practice/observation-trainer/:path*", destination: "/think/observation-trainer/:path*", permanent: true },
      { source: "/practice/foresight-trainer/:path*", destination: "/think/foresight-trainer/:path*", permanent: true },
      { source: "/practice/battleground/:path*", destination: "/think/battleground/:path*", permanent: true },
      { source: "/practice/simulator/:path*", destination: "/think/simulator/:path*", permanent: true },
      { source: "/practice/guess-game/:path*", destination: "/think/guess-game/:path*", permanent: true },
      // Brain Dump was merged into Notes.
      { source: "/tools/brain-dump/:path*", destination: "/organise/notes", permanent: false },
      // Flexible Writer is now the prebuilt Writer agent, switched on here.
      { source: "/tools/flexible-writer", destination: "/agent-builder/setup", permanent: false },
      // The Explain app is now prebuilt agents. Old links go to the matching agent.
      { source: "/learning/explainer/feynman", destination: "/chat/agents?agent=builtin-feynman", permanent: false },
      { source: "/learning/explainer/socratic", destination: "/chat/agents?agent=builtin-socratic", permanent: false },
      { source: "/learning/explainer/explain", destination: "/chat/agents?agent=builtin-explain", permanent: false },
      { source: "/learning/explainer/atoz", destination: "/learning/course-builder", permanent: false },
      { source: "/learning/explainer/atozpointer", destination: "/learning/key-points", permanent: false },
      { source: "/learning/conceptual-bridge", destination: "/chat/agents?agent=builtin-bridge", permanent: false },
      {
        source: "/learning/explainer",
        has: [{ type: "query", key: "tool", value: "feynman" }],
        destination: "/chat/agents?agent=builtin-feynman",
        permanent: false,
      },
      {
        source: "/learning/explainer",
        has: [{ type: "query", key: "tool", value: "socratic" }],
        destination: "/chat/agents?agent=builtin-socratic",
        permanent: false,
      },
      {
        source: "/learning/explainer",
        has: [{ type: "query", key: "tool", value: "conceptual-bridge" }],
        destination: "/chat/agents?agent=builtin-bridge",
        permanent: false,
      },
      { source: "/learning/explainer", destination: "/chat/agents?agent=builtin-explain", permanent: false },
    ];
  },

  experimental: {
    // Import only the icons/components each file uses instead of whole barrel files.
    // This cuts dev compile time, since lucide-react is imported by ~670 files.
    optimizePackageImports: ["lucide-react", "radix-ui", "@xyflow/react", "chart.js"],
    serverActions: {
      bodySizeLimit: "30mb",
    },
    proxyClientMaxBodySize: "500mb",
  }
};

export default nextConfig;
