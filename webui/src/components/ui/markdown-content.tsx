// src/components/ui/markdown-content.tsx
/**
 * Enhanced Markdown Content Renderer with Full GFM & Math Support.
 * Renders GitHub-flavored Markdown (tables, task lists, strikethrough) and
 * LaTeX mathematical formulas ($inline$ and $$block$$) using KaTeX.
 * Features responsive tables, accessible code blocks, and semantic typography.
 * 
 * FIX: Uses <div> for paragraphs to prevent invalid nesting of block elements (tables, divs)
 * inside <p> tags, which causes React hydration errors.
 */

"use client";

import React from "react";
import { ChevronDown } from "lucide-react";
import ReactMarkdown, { type Options } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import "katex/dist/katex.min.css";
import { cn } from "@/lib/utils";
import { splitMarkdownCards } from "@/lib/markdown-cards";
import { CodeBlock } from "./code-block";
import { Card, CardContent } from "./card";
import { Components } from "react-markdown";
import { ListenButton } from "@/features/voice/components/ListenButton";

interface MarkdownContentProps {
  /** Raw Markdown content string */
  content: string;
  /** Additional Tailwind classes for container */
  className?: string;
  /** Color scheme variant for specialized contexts */
  variant?: "default" | "amber" | "slate";
  /** Enable LaTeX math rendering */
  enableMath?: boolean;
  /** Show a Listen control that reads the response aloud. On by default. */
  listen?: boolean;
  /**
   * "auto" (default) uses "cards" when the content has several "##" sections or any "###" item,
   * and "prose" for a short reply. "prose" always renders one document. "cards" always splits it
   * into one card per "##" section (or "---" block), with each "###" item in its own collapsible card.
   */
  layout?: "auto" | "prose" | "cards";
  /** Cards layout only: render each collapsible "###" item open on first paint. Default false (collapsed). */
  defaultOpen?: boolean;
  /** Text direction for the prose layout, for example "auto" for Urdu or Persian verse. */
  dir?: "auto" | "ltr" | "rtl";
  /** Prose layout only: accessible name for the <article> (for example "Note preview"). */
  ariaLabel?: string;
  /**
   * Prose layout only. "default" uses the sized prose classes (sm, md, lg). "base" uses plain
   * `prose` so the host sets the size through className. "compact" stays at the sm size on every
   * breakpoint, for feedback boxes and small cards.
   */
  size?: "default" | "base" | "compact";
  /**
   * Prose layout only. Extra element overrides merged over the built-in ones, so a caller can
   * replace a tag (for example `a` for wikilinks or `img` for note-relative assets). Omit it for the default output.
   */
  components?: Components;
  /** Prose layout only. Overrides react-markdown's URL check (for example to allow a custom scheme). */
  urlTransform?: NonNullable<Options["urlTransform"]>;
}

const variantStyles = {
  default: "prose-slate dark:prose-invert",
  amber: "prose-amber prose-headings:text-amber-900 prose-p:text-amber-900 prose-strong:text-amber-950 prose-code:text-amber-800 prose-code:bg-amber-100 dark:prose-invert dark:prose-headings:text-amber-100 dark:prose-p:text-amber-100/90 dark:prose-strong:text-amber-50 dark:prose-code:text-amber-200 dark:prose-code:bg-amber-900/30",
  slate: "prose-slate prose-headings:text-slate-900 prose-p:text-slate-700 prose-strong:text-slate-900 dark:prose-invert"
};

function MarkdownCards({
  content,
  className,
  variant,
  enableMath,
  listen,
  defaultOpen,
}: Required<Pick<MarkdownContentProps, "content" | "variant" | "enableMath" | "listen" | "defaultOpen">> & { className?: string }) {
  const sections = splitMarkdownCards(content);
  const cards = (
    <div className={cn("min-w-0 space-y-4", className)}>
      {sections.map((section, index) => (
        <Card key={`${index}-${section.title}`} className="min-w-0">
          <CardContent className="min-w-0 space-y-4 p-4 sm:p-5">
            {section.title && <h3 className="text-base font-semibold tracking-tight text-foreground">{section.title}</h3>}
            {section.intro && (
              <MarkdownContent content={section.intro} variant={variant} enableMath={enableMath} listen={false} />
            )}
            {section.items.length > 0 && (
              <ul className="grid items-start gap-3 md:grid-cols-2">
                {section.items.map((item, itemIndex) => (
                  <li key={`${itemIndex}-${item.title}`} className="min-w-0">
                    {/* Collapsed by default so a long result fits on screen. Native details: keyboard and screen-reader friendly. */}
                    <details open={defaultOpen} className="group min-w-0 rounded-lg border border-border bg-card">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold text-foreground hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                        <h4 className="min-w-0 break-words text-left">{item.title}</h4>
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                      </summary>
                      {item.body && (
                        <div className="min-w-0 px-4 pb-4 pt-1">
                          <MarkdownContent content={item.body} variant={variant} enableMath={enableMath} listen={false} />
                        </div>
                      )}
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  );

  if (!listen) return cards;

  return (
    <div className="relative min-w-0">
      {cards}
      {content.trim() && (
        <div className="mt-1 flex justify-end">
          <ListenButton text={content} label="response" />
        </div>
      )}
    </div>
  );
}

export function MarkdownContent({
  content,
  className,
  variant = "default",
  enableMath = true,
  listen = true,
  layout = "auto",
  defaultOpen = false,
  dir,
  ariaLabel,
  size = "default",
  components: extraComponents,
  urlTransform,
}: MarkdownContentProps) {
  const useCards =
    layout === "cards" ||
    (layout === "auto" && (() => {
      const sections = splitMarkdownCards(content);
      return sections.length > 1 || sections.some((s) => s.items.length > 0);
    })());

  if (useCards) {
    return (
      <MarkdownCards
        content={content}
        className={className}
        variant={variant}
        enableMath={enableMath}
        listen={listen}
        defaultOpen={defaultOpen}
      />
    );
  }

  const defaultComponents: Components = {
    // Syntax-highlighted code blocks vs inline code
    code: ({ node, className: codeClassName, children, ...props }) => {
      const match = /language-(\w+)/.exec(codeClassName || "");
      const language = match ? match[1] : "text";
      const code = String(children).replace(/\n$/, "");
      const isInline = !match;

      if (isInline) {
        return (
          <code
            className="relative rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm font-semibold text-foreground"
            {...props}
          >
            {children}
          </code>
        );
      }

      return (
        <CodeBlock
          code={code}
          language={language}
          className="my-6"
        />
      );
    },
    // Responsive table wrapper with overflow handling
    table: ({ children }) => (
      <div className="my-6 w-full overflow-x-auto rounded-lg border border-border bg-card">
        <table className="w-full border-collapse text-sm">
          {children}
        </table>
      </div>
    ),
    thead: ({ children }) => (
      <thead className="bg-muted/50 border-b border-border">
        {children}
      </thead>
    ),
    th: ({ children }) => (
      <th className="border-b border-border px-4 py-3 text-left font-semibold text-foreground bg-muted/30">
        {children}
      </th>
    ),
    td: ({ children }) => (
      <td className="border-b border-border px-4 py-3 text-foreground/80 align-top">
        {children}
      </td>
    ),
    tr: ({ children }) => (
      <tr className="transition-colors hover:bg-muted/30 last:border-b-0">
        {children}
      </tr>
    ),
    // Semantic headings with scroll margins for anchor links
    h1: ({ children }) => (
      <h1 className="scroll-m-20 text-3xl font-extrabold tracking-tight lg:text-4xl mb-4 mt-8 first:mt-0 text-foreground">
        {children}
      </h1>
    ),
    h2: ({ children }) => (
      <h2 className="scroll-m-20 border-b pb-2 text-2xl font-semibold tracking-tight first:mt-0 mt-10 mb-4 text-foreground">
        {children}
      </h2>
    ),
    h3: ({ children }) => (
      <h3 className="scroll-m-20 text-xl font-semibold tracking-tight mt-8 mb-3 text-foreground">
        {children}
      </h3>
    ),
    h4: ({ children }) => (
      <h4 className="scroll-m-20 text-lg font-semibold tracking-tight mt-6 mb-2 text-foreground">
        {children}
      </h4>
    ),
    // Lists with proper spacing and markers
    ul: ({ children }) => (
      <ul className="my-6 ml-6 list-disc [&>li]:mt-2 marker:text-muted-foreground">
        {children}
      </ul>
    ),
    ol: ({ children }) => (
      <ol className="my-6 ml-6 list-decimal [&>li]:mt-2 marker:text-muted-foreground">
        {children}
      </ol>
    ),
    li: ({ children }) => (
      <li className="leading-relaxed">
        {children}
      </li>
    ),
    // Task lists (GFM)
    input: ({ checked }) => (
      <input
        type="checkbox"
        checked={checked}
        readOnly
        className="mr-2 h-4 w-4 rounded border-border text-primary focus:ring-primary"
      />
    ),
    // Blockquotes with accent border
    blockquote: ({ children }) => (
      <blockquote className="mt-6 border-l-4 border-primary/30 bg-muted/30 pl-4 py-2 pr-4 italic text-muted-foreground rounded-r-lg">
        {children}
      </blockquote>
    ),
    // Horizontal rule
    hr: () => <hr className="my-8 border-border" />,
    // External links with security attributes
    a: ({ href, children }) => {
      const isExternal = href?.startsWith("http");
      return (
        <a
          href={href}
          className="font-medium text-primary underline underline-offset-4 hover:text-primary/80 transition-colors break-words"
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noopener noreferrer" : undefined}
        >
          {children}
        </a>
      );
    },
    // Paragraphs with adequate leading - CHANGED TO DIV to prevent invalid nesting
    // This allows block elements (like tables wrapped in divs) to be nested without hydration errors
    p: ({ children }) => (
      <div className="leading-7 [&:not(:first-child)]:mt-6 text-foreground/90 break-words">
        {children}
      </div>
    ),
    // Bold and italic with proper color contrast
    strong: ({ children }) => (
      <strong className="font-semibold text-foreground">
        {children}
      </strong>
    ),
    em: ({ children }) => (
      <em className="italic text-foreground/90">
        {children}
      </em>
    ),
    // Strikethrough (GFM)
    del: ({ children }) => (
      <del className="line-through text-muted-foreground">
        {children}
      </del>
    ),
  };

  // Caller overrides win over the defaults. Without extraComponents the output is unchanged.
  const components: Components = extraComponents
    ? { ...defaultComponents, ...extraComponents }
    : defaultComponents;

  const article = (
    <article aria-label={ariaLabel} dir={dir} className={cn(
      size === "base"
        ? "prose max-w-none"
        : size === "compact"
          ? "prose prose-sm max-w-none"
          : "prose prose-sm md:prose-base lg:prose-lg max-w-none",
      "prose-headings:scroll-m-20 prose-headings:tracking-tight",
      "prose-a:text-primary prose-a:no-underline hover:prose-a:underline",
      "prose-code:rounded-md prose-code:bg-muted prose-code:px-1.5 prose-code:py-0.5 prose-code:font-mono prose-code:text-sm prose-code:font-medium prose-code:before:content-none prose-code:after:content-none",
      "prose-pre:bg-transparent prose-pre:p-0",
      variantStyles[variant],
      className
    )}>
      <ReactMarkdown
        remarkPlugins={[
          remarkGfm,
          ...(enableMath ? [remarkMath] : [])
        ]}
        rehypePlugins={enableMath ? [rehypeKatex] : []}
        components={components}
        {...(urlTransform ? { urlTransform } : {})}
      >
        {content}
      </ReactMarkdown>
    </article>
  );

  if (!listen) return article;

  return (
    <div className="relative min-w-0">
      {article}
      {content.trim() && (
        <div className="mt-1 flex justify-end">
          <ListenButton text={content} label="response" />
        </div>
      )}
    </div>
  );
}