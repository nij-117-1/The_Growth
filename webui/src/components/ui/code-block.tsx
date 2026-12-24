// src/components/ui/code-block.tsx
"use client";

/**
 * Syntax-highlighted Code Block with Copy-to-Clipboard.
 * Uses react-syntax-highlighter with PrismLight for optimal bundle size.
 * Includes visual feedback during copy operations and supports filename headers.
 */

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";
import { PrismLight as SyntaxHighlighter } from "react-syntax-highlighter";
import tsx from "react-syntax-highlighter/dist/cjs/languages/prism/tsx";
import typescript from "react-syntax-highlighter/dist/cjs/languages/prism/typescript";
import javascript from "react-syntax-highlighter/dist/cjs/languages/prism/javascript";
import json from "react-syntax-highlighter/dist/cjs/languages/prism/json";
import css from "react-syntax-highlighter/dist/cjs/languages/prism/css";
import python from "react-syntax-highlighter/dist/cjs/languages/prism/python";
import bash from "react-syntax-highlighter/dist/cjs/languages/prism/bash";
import { oneDark } from "react-syntax-highlighter/dist/cjs/styles/prism";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

// Register commonly used languages to keep bundle size minimal
SyntaxHighlighter.registerLanguage("tsx", tsx);
SyntaxHighlighter.registerLanguage("typescript", typescript);
SyntaxHighlighter.registerLanguage("javascript", javascript);
SyntaxHighlighter.registerLanguage("json", json);
SyntaxHighlighter.registerLanguage("css", css);
SyntaxHighlighter.registerLanguage("python", python);
SyntaxHighlighter.registerLanguage("bash", bash);

interface CodeBlockProps {
  /** Raw code content to display */
  code: string;
  /** Programming language for syntax highlighting */
  language?: string;
  /** Optional filename to display in header */
  filename?: string;
  /** Additional Tailwind classes */
  className?: string;
}

export function CodeBlock({
  code,
  language = "text",
  filename,
  className,
}: CodeBlockProps) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (status === "idle") return;
    const timer = setTimeout(() => setStatus("idle"), 2000);
    return () => clearTimeout(timer);
  }, [status]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("copied");
    } catch {
      setStatus("failed"); // Clipboard blocked (for example on a non-secure page).
    }
  };

  const label = status === "copied" ? "Copied" : status === "failed" ? "Copy failed" : "Copy";

  return (
    // not-prose: the surrounding prose styles must not restyle the code inside the dark block.
    <div className={cn("not-prose min-w-0 overflow-hidden rounded-lg border border-border bg-[#1e1e1e]", className)}>
      {/* A header row, so the button never covers the first line of code. */}
      <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-[#252526] pl-4 pr-1">
        <span className="min-w-0 truncate font-mono text-xs text-zinc-400">
          {filename ?? (language === "text" ? "" : language)}
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-8 shrink-0 gap-1.5 text-zinc-300 hover:bg-white/10 hover:text-white max-lg:h-11 sm:max-lg:h-11"
          onClick={handleCopy}
          aria-label={status === "idle" ? "Copy code" : label}
        >
          {status === "copied" ? (
            <Check className="h-4 w-4 text-green-400" aria-hidden />
          ) : (
            <Copy className="h-4 w-4" aria-hidden />
          )}
          <span className="text-xs">{label}</span>
        </Button>
      </div>

      <SyntaxHighlighter
        language={language}
        style={oneDark}
        customStyle={{
          margin: 0,
          padding: "1rem",
          background: "transparent",
          fontSize: "0.875rem",
          lineHeight: "1.7142857",
          overflowX: "auto",
        }}
        codeTagProps={{ className: "font-mono", style: { background: "transparent" } }}
        tabIndex={0}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}
