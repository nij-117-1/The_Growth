// src/components/ui/markdown-content.tsx
/**
 * Enhanced Markdown Content Renderer with Full GFM & Math Support.
 * Renders GitHub-flavored Markdown (tables, task lists, strikethrough) and
 * LaTeX mathematical formulas ($inline$ and $$block$$) using KaTeX.
 * Features responsive tables, accessible code blocks, and semantic typography.
 * 
 * Paragraphs render as <div> to avoid invalid nesting of blocks inside <p> (hydration errors).
 * Raw HTML is not rendered and unsafe link schemes are stripped (react-markdown defaults).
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
import { escapeBlockMarkers, normalizeMath, splitMarkdownCards } from "@/lib/markdown-cards";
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
  /** Language name of the content, for example "Japanese", so Listen picks a matching voice. */
  language?: string;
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

// Card titles keep their inline Markdown (bold, code, math). Links become text: a title is a toggle.
const titleComponents: Components = {
  p: ({ children }) => <>{children}</>,
  a: ({ children }) => <>{children}</>,
};

function CardTitle({ title, enableMath }: { title: string; enableMath: boolean }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm, ...(enableMath ? [remarkMath] : [])]}
      rehypePlugins={enableMath ? [rehypeKatex] : []}
      components={titleComponents}
    >
      {escapeBlockMarkers(enableMath ? normalizeMath(title) : title)}
    </ReactMarkdown>
  );
}

function MarkdownCards({
  content,
  className,
  variant,
  enableMath,
  listen,
  language,
  defaultOpen,
}: Required<Pick<MarkdownContentProps, "content" | "variant" | "enableMath" | "listen" | "defaultOpen">> & { className?: string; language?: string }) {
  const sections = splitMarkdownCards(content);
  const cards = (
    <div className={cn("min-w-0 space-y-4", className)}>
      {sections.map((section, index) => (
        <Card key={`${index}-${section.title}`} className="min-w-0">
          <CardContent className="min-w-0 space-y-4 p-4 sm:p-5">
            {section.title && (
              <h3 className="break-words text-base font-semibold tracking-tight text-foreground">
                <CardTitle title={section.title} enableMath={enableMath} />
              </h3>
            )}
            {section.intro && (
              <MarkdownContent content={section.intro} variant={variant} enableMath={enableMath} listen={false} layout="prose" size="base" />
            )}
            {section.items.length > 0 && (
              <ul className="grid items-start gap-3 md:grid-cols-2">
                {section.items.map((item, itemIndex) => (
                  <li key={`${itemIndex}-${item.title}`} className="min-w-0">
                    {/* Collapsed by default so a long result fits on screen. Native details: keyboard and screen-reader friendly. */}
                    <details open={defaultOpen} className="group min-w-0 rounded-lg border border-border bg-card">
                      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 font-semibold text-foreground hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                        <h4 className="min-w-0 break-words text-left">
                          <CardTitle title={item.title} enableMath={enableMath} />
                        </h4>
                        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
                      </summary>
                      {item.body && (
                        <div className="min-w-0 px-4 pb-4 pt-1">
                          <MarkdownContent content={item.body} variant={variant} enableMath={enableMath} listen={false} layout="prose" size="base" />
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
          <ListenButton text={content} label="response" language={language} />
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
  language,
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
    (layout === "auto" && !extraComponents && !urlTransform && (() => {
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
        language={language}
        defaultOpen={defaultOpen}
      />
    );
  }

  /* eslint-disable @typescript-eslint/no-unused-vars -- `node` is taken out so it never reaches the DOM. */
  const defaultComponents: Components = {
    // Inline code only. Fenced blocks are handled by `pre`, with or without a language.
    code: ({ node, className: codeClassName, children, ...props }) => (
      <code
        className={cn(
          "relative break-words rounded bg-muted px-[0.3rem] py-[0.2rem] font-mono text-sm font-semibold text-foreground",
          codeClassName
        )}
        {...props}
      >
        {children}
      </code>
    ),
    pre: ({ node, children }) => {
      const child = node?.children[0];
      if (!child || child.type !== "element" || child.tagName !== "code") return <pre>{children}</pre>;
      const classes = child.properties.className;
      const language = /language-([\w+#-]+)/.exec(Array.isArray(classes) ? classes.join(" ") : "")?.[1] ?? "text";
      const code = child.children.map((part) => (part.type === "text" ? part.value : "")).join("");
      return <CodeBlock code={code.replace(/\n$/, "")} language={language} className="my-4" />;
    },
    // Wide tables scroll inside their own box. Focusable, so keyboard users can scroll it too.
    table: ({ children }) => (
      <div
        role="region"
        aria-label="Table"
        tabIndex={0}
        className="my-6 w-full overflow-x-auto rounded-lg border border-border bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <table className="my-0! w-full border-collapse text-sm">{children}</table>
      </div>
    ),
    thead: ({ children }) => <thead className="border-b border-border bg-muted/50">{children}</thead>,
    // `style` carries the GFM column alignment.
    th: ({ children, style }) => (
      <th style={style} className="border-b border-border bg-muted/30 px-4 py-3 text-left font-semibold text-foreground">
        {children}
      </th>
    ),
    td: ({ children, style }) => (
      <td style={style} className="border-b border-border px-4 py-3 align-top text-foreground/80">
        {children}
      </td>
    ),
    tr: ({ children }) => <tr className="transition-colors last:border-b-0 hover:bg-muted/30">{children}</tr>,
    // Headings stay below the page's own h1 in size. Props are passed on: footnotes need the ids.
    h1: ({ node, className: c, ...props }) => (
      <h1 {...props} className={cn("mb-4 mt-8 scroll-m-20 text-2xl font-bold tracking-tight text-foreground first:mt-0", c)} />
    ),
    h2: ({ node, className: c, ...props }) => (
      <h2 {...props} className={cn("mb-3 mt-8 scroll-m-20 border-b pb-2 text-xl font-semibold tracking-tight text-foreground first:mt-0", c)} />
    ),
    h3: ({ node, className: c, ...props }) => (
      <h3 {...props} className={cn("mb-2 mt-6 scroll-m-20 text-lg font-semibold tracking-tight text-foreground first:mt-0", c)} />
    ),
    h4: ({ node, className: c, ...props }) => (
      <h4 {...props} className={cn("mb-2 mt-4 scroll-m-20 text-base font-semibold tracking-tight text-foreground first:mt-0", c)} />
    ),
    // `start` and the task-list class come through in props.
    ul: ({ node, className: c, ...props }) => (
      <ul
        {...props}
        className={cn("my-4 ml-6 list-disc marker:text-muted-foreground [&>li]:mt-2 [&_ol]:my-2 [&_ul]:my-2", c?.includes("contains-task-list") && "ml-0 list-none pl-0", c)}
      />
    ),
    ol: ({ node, className: c, ...props }) => (
      <ol
        {...props}
        className={cn("my-4 ml-6 list-decimal marker:text-muted-foreground [&>li]:mt-2 [&_ol]:my-2 [&_ul]:my-2", c)}
      />
    ),
    li: ({ node, className: c, ...props }) => <li {...props} className={cn("leading-relaxed", c)} />,
    // Task lists (GFM). Read-only: the state comes from the Markdown.
    input: ({ checked }) => (
      <input
        type="checkbox"
        checked={!!checked}
        readOnly
        disabled
        aria-label={checked ? "Done" : "Not done"}
        className="mr-2 h-4 w-4 rounded border-border align-middle accent-primary"
      />
    ),
    blockquote: ({ children }) => (
      <blockquote className="mt-6 rounded-r-lg border-l-4 border-primary/30 bg-muted/30 py-2 pl-4 pr-4 italic text-muted-foreground">
        {children}
      </blockquote>
    ),
    hr: () => <hr className="my-8 border-border" />,
    // Unsafe schemes are already removed by react-markdown's URL check.
    a: ({ node, className: c, href, children, ...props }) => {
      const isExternal = !!href && /^(https?:)?\/\//i.test(href);
      if (!href) return <span>{children}</span>; // a blocked URL must not become a link to this page
      return (
        <a
          {...props}
          href={href}
          className={cn("break-words font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary/80", c)}
          target={isExternal ? "_blank" : undefined}
          rel={isExternal ? "noopener noreferrer" : undefined}
        >
          {children}
        </a>
      );
    },
    img: ({ node, src, alt, ...props }) =>
      typeof src === "string" && src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img {...props} src={src} alt={alt ?? ""} loading="lazy" referrerPolicy="no-referrer" className="h-auto max-w-full rounded-lg" />
      ) : null,
    // A <div>, not <p>: paragraphs can hold block elements, which would break hydration.
    p: ({ children }) => (
      <div className="break-words leading-7 text-foreground/90 [&:not(:first-child)]:mt-4">{children}</div>
    ),
    strong: ({ children }) => <strong className="font-semibold text-foreground">{children}</strong>,
    em: ({ children }) => <em className="italic text-foreground/90">{children}</em>,
    del: ({ children }) => <del className="text-muted-foreground line-through">{children}</del>,
  };

  /* eslint-enable @typescript-eslint/no-unused-vars */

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
      // Long words and URLs wrap; a wide formula scrolls instead of widening the page.
      "min-w-0 break-words [&_.katex-display]:overflow-x-auto [&_.katex-display]:overflow-y-hidden [&_.katex-display]:py-1",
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
        {enableMath ? normalizeMath(content) : content}
      </ReactMarkdown>
    </article>
  );

  if (!listen) return article;

  return (
    <div className="relative min-w-0">
      {article}
      {content.trim() && (
        <div className="mt-1 flex justify-end">
          <ListenButton text={content} label="response" language={language} />
        </div>
      )}
    </div>
  );
}