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
      // Brain Dump was merged into Notes.
      { source: "/tools/brain-dump/:path*", destination: "/notes", permanent: false },
      // Flexible Writer is now the prebuilt Writer agent, switched on here.
      { source: "/tools/flexible-writer", destination: "/agent-builder/setup", permanent: false },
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
