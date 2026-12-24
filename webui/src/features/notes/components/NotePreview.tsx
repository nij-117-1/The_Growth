"use client";

// src/features/notes/components/NotePreview.tsx
/**
 * Live preview for a note. Renders through the shared MarkdownContent (no second
 * Markdown renderer). Raw HTML in a note is not rendered (no rehype-raw), so a note
 * cannot inject markup into the page. [[wikilinks]] open other notes through onOpenLink,
 * and relative images resolve through the notes asset route.
 */
import React, { useMemo } from "react";
import { defaultUrlTransform, type Components } from "react-markdown";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { dirOf, resolveRelative, rewriteWikilinks, slugify } from "../lib/note-meta";

/** Maps an image src to the notes asset route. Remote and data URLs are left as they are. */
function imageSrcFor(src: string | undefined, notePath: string): string {
  if (!src) return "";
  if (/^(https?:|data:)/i.test(src)) return src;
  let decoded = src;
  try {
    decoded = decodeURIComponent(src);
  } catch {
    // Keep the raw value if it is not valid percent-encoding.
  }
  const resolved = resolveRelative(dirOf(notePath), decoded);
  return resolved ? `/api/notes/asset?p=${encodeURIComponent(resolved)}` : "";
}

interface NotePreviewProps {
  content: string;
  /** Root-relative path of the open note, used to resolve relative image links. */
  notePath: string;
  onOpenLink: (target: string) => void;
}

function textOf(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(textOf).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) return textOf(node.props.children);
  return "";
}

function makeHeading(tag: "h1" | "h2" | "h3" | "h4" | "h5" | "h6", className: string) {
  function Heading({ children }: { children?: React.ReactNode }) {
    const Tag = tag;
    return (
      <Tag id={slugify(textOf(children))} className={className}>
        {children}
      </Tag>
    );
  }
  Heading.displayName = tag;
  return Heading;
}

const headingComponents: Components = {
  h1: makeHeading("h1", "scroll-mt-4 text-3xl font-bold tracking-tight"),
  h2: makeHeading("h2", "scroll-mt-4 text-2xl font-semibold"),
  h3: makeHeading("h3", "scroll-mt-4 text-xl font-semibold"),
  h4: makeHeading("h4", "scroll-mt-4 text-lg font-semibold"),
  h5: makeHeading("h5", "scroll-mt-4 font-semibold"),
  h6: makeHeading("h6", "scroll-mt-4 font-semibold"),
};

export function NotePreview({ content, notePath, onOpenLink }: NotePreviewProps) {
  const components = useMemo<Components>(
    () => ({
      ...headingComponents,
      a({ href, children }) {
        if (href?.startsWith("wikilink:")) {
          const target = decodeURIComponent(href.slice("wikilink:".length));
          return (
            <button
              type="button"
              onClick={() => onOpenLink(target)}
              className="font-medium text-primary underline underline-offset-2 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {children}
            </button>
          );
        }
        const external = /^https?:/i.test(href ?? "");
        return (
          <a
            href={href}
            className="text-primary underline underline-offset-2 hover:opacity-80"
            {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {children}
          </a>
        );
      },
      img({ src, alt }) {
        const url = imageSrcFor(typeof src === "string" ? src : undefined, notePath);
        if (!url) {
          const shown = typeof src === "string" ? src : "";
          return (
            <span className="text-sm text-muted-foreground">
              Image not found{shown ? `: ${shown}` : ""}. Check the file name or upload it again.
            </span>
          );
        }
        // eslint-disable-next-line @next/next/no-img-element
        return <img src={url} alt={alt ?? ""} loading="lazy" className="my-4 max-w-full rounded-md" />;
      },
    }),
    [onOpenLink, notePath],
  );

  return (
    <MarkdownContent
      content={rewriteWikilinks(content)}
      layout="prose"
      listen={false}
      size="base"
      ariaLabel="Note preview"
      className="mx-auto max-w-[65ch]"
      components={components}
      urlTransform={(url) => (url.startsWith("wikilink:") ? url : defaultUrlTransform(url))}
    />
  );
}
