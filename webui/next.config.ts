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
      // Brain Dump was merged into Notes.
      { source: "/tools/brain-dump/:path*", destination: "/notes", permanent: false },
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
