"use client";

// src/features/notes/components/NoteTree.tsx
/**
 * File tree for the notes folder. Implements the WAI-ARIA tree pattern:
 *   Up/Down move, Right expands or enters a folder, Left collapses or goes to
 *   the parent, Home/End jump, Enter opens, F2 renames, Delete moves to trash.
 * Items can also be dragged onto a folder to move them.
 */
import { useMemo, useState, type KeyboardEvent, type DragEvent } from "react";
import { ChevronRight, FileText, Folder, FolderOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TreeEntry } from "../types";

interface TreeNode {
  entry: TreeEntry;
  children: TreeNode[];
}

interface VisibleItem {
  entry: TreeEntry;
  level: number;
  parent: string | null;
}

export type TreeSort = "name" | "recent";

interface NoteTreeProps {
  entries: TreeEntry[];
  selected: string | null;
  openFolders: Set<string>;
  sortBy: TreeSort;
  onToggleFolder: (path: string) => void;
  onOpenNote: (path: string) => void;
  onRename: (path: string) => void;
  onDelete: (path: string) => void;
  onMove: (from: string, toFolder: string) => void;
  /** Opens the "move to folder" dialog for an item (keyboard users press M). */
  onRequestMove: (path: string) => void;
}

/** Short date such as "3 Jan", shown next to each note. */
function editedLabel(ms: number): string {
  return new Date(ms).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function buildTree(entries: TreeEntry[], sortBy: TreeSort): TreeNode[] {
  const byPath = new Map<string, TreeNode>();
  for (const entry of entries) byPath.set(entry.path, { entry, children: [] });

  const roots: TreeNode[] = [];
  for (const node of byPath.values()) {
    const slash = node.entry.path.lastIndexOf("/");
    const parent = slash === -1 ? undefined : byPath.get(node.entry.path.slice(0, slash));
    (parent ? parent.children : roots).push(node);
  }

  const sortNodes = (nodes: TreeNode[]) => {
    nodes.sort((a, b) => {
      if (a.entry.kind !== b.entry.kind) return a.entry.kind === "folder" ? -1 : 1;
      if (sortBy === "recent" && a.entry.kind === "note") return b.entry.updatedAt - a.entry.updatedAt;
      return a.entry.name.localeCompare(b.entry.name);
    });
    nodes.forEach((n) => sortNodes(n.children));
  };
  sortNodes(roots);
  return roots;
}

function flatten(nodes: TreeNode[], openFolders: Set<string>, level: number, parent: string | null, out: VisibleItem[]) {
  for (const node of nodes) {
    out.push({ entry: node.entry, level, parent });
    if (node.entry.kind === "folder" && openFolders.has(node.entry.path)) {
      flatten(node.children, openFolders, level + 1, node.entry.path, out);
    }
  }
}

export function NoteTree({
  entries,
  selected,
  openFolders,
  sortBy,
  onToggleFolder,
  onOpenNote,
  onRename,
  onDelete,
  onMove,
  onRequestMove,
}: NoteTreeProps) {
  const [focusPath, setFocusPath] = useState<string | null>(null);
  const [dropTarget, setDropTarget] = useState<string | null>(null);

  const visible = useMemo(() => {
    const out: VisibleItem[] = [];
    flatten(buildTree(entries, sortBy), openFolders, 1, null, out);
    return out;
  }, [entries, openFolders, sortBy]);

  const tabStop = visible.find((v) => v.entry.path === focusPath)?.entry.path
    ?? visible.find((v) => v.entry.path === selected)?.entry.path
    ?? visible[0]?.entry.path
    ?? null;

  function focusItem(path: string) {
    setFocusPath(path);
    requestAnimationFrame(() => {
      const el = document.querySelector<HTMLElement>(`[data-notes-path="${CSS.escape(path)}"]`);
      el?.focus();
    });
  }

  function activate(item: VisibleItem) {
    if (item.entry.kind === "folder") onToggleFolder(item.entry.path);
    else onOpenNote(item.entry.path);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const index = visible.findIndex((v) => v.entry.path === tabStop);
    if (index === -1) return;
    const item = visible[index];
    const isFolder = item.entry.kind === "folder";
    const isOpen = isFolder && openFolders.has(item.entry.path);

    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        if (visible[index + 1]) focusItem(visible[index + 1].entry.path);
        break;
      case "ArrowUp":
        event.preventDefault();
        if (visible[index - 1]) focusItem(visible[index - 1].entry.path);
        break;
      case "Home":
        event.preventDefault();
        if (visible[0]) focusItem(visible[0].entry.path);
        break;
      case "End":
        event.preventDefault();
        if (visible.length) focusItem(visible[visible.length - 1].entry.path);
        break;
      case "ArrowRight":
        event.preventDefault();
        if (isFolder && !isOpen) onToggleFolder(item.entry.path);
        else if (isOpen && visible[index + 1]) focusItem(visible[index + 1].entry.path);
        break;
      case "ArrowLeft":
        event.preventDefault();
        if (isOpen) onToggleFolder(item.entry.path);
        else if (item.parent) focusItem(item.parent);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        activate(item);
        break;
      case "F2":
        event.preventDefault();
        onRename(item.entry.path);
        break;
      case "m":
      case "M":
        // Keyboard alternative to dragging: choose a destination folder.
        event.preventDefault();
        onRequestMove(item.entry.path);
        break;
      case "Delete":
      case "Backspace":
        event.preventDefault();
        onDelete(item.entry.path);
        break;
      default:
        break;
    }
  }

  function handleDragStart(event: DragEvent<HTMLDivElement>, path: string) {
    event.dataTransfer.setData("text/plain", path);
    event.dataTransfer.effectAllowed = "move";
  }

  function handleDrop(event: DragEvent<HTMLElement>, folder: string) {
    event.preventDefault();
    setDropTarget(null);
    const from = event.dataTransfer.getData("text/plain");
    if (from && from !== folder) onMove(from, folder);
  }

  if (visible.length === 0) {
    return (
      <p className="px-3 py-4 text-sm text-muted-foreground">
        No notes yet. Use the new note icon above this list to create your first one.
      </p>
    );
  }

  return (
    <div
      role="tree"
      aria-label="Notes and folders"
      onKeyDown={handleKeyDown}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => handleDrop(e, "")}
      className="space-y-0.5"
    >
      {visible.map((item) => {
        const { entry, level } = item;
        const isFolder = entry.kind === "folder";
        const isOpen = isFolder && openFolders.has(entry.path);
        const isSelected = entry.path === selected;
        const isDropTarget = dropTarget === entry.path;

        return (
          <div
            key={entry.path}
            role="treeitem"
            aria-level={level}
            aria-selected={isSelected}
            aria-expanded={isFolder ? isOpen : undefined}
            aria-label={isFolder ? `${entry.name} folder` : entry.name}
            tabIndex={entry.path === tabStop ? 0 : -1}
            data-notes-path={entry.path}
            draggable
            onDragStart={(e) => handleDragStart(e, entry.path)}
            onDragOver={(e) => {
              if (!isFolder) return;
              e.preventDefault();
              e.stopPropagation();
              setDropTarget(entry.path);
            }}
            onDragLeave={() => setDropTarget((t) => (t === entry.path ? null : t))}
            onDrop={(e) => {
              if (!isFolder) return;
              e.stopPropagation();
              handleDrop(e, entry.path);
            }}
            onClick={() => {
              setFocusPath(entry.path);
              activate(item);
            }}
            onFocus={() => setFocusPath(entry.path)}
            style={{ paddingLeft: `${(level - 1) * 14 + 8}px` }}
            className={cn(
              "flex cursor-pointer items-center gap-1.5 rounded-md py-1.5 pr-2 text-sm outline-none",
              "focus-visible:ring-2 focus-visible:ring-ring",
              isSelected ? "bg-accent font-medium text-accent-foreground" : "hover:bg-muted",
              isDropTarget ? "ring-2 ring-primary" : "",
            )}
          >
            {isFolder ? (
              <ChevronRight
                aria-hidden="true"
                className={cn("h-3.5 w-3.5 shrink-0 transition-transform", isOpen ? "rotate-90" : "")}
              />
            ) : (
              <span aria-hidden="true" className="w-3.5 shrink-0" />
            )}
            {isFolder ? (
              isOpen ? (
                <FolderOpen aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-600" />
              ) : (
                <Folder aria-hidden="true" className="h-4 w-4 shrink-0 text-amber-600" />
              )
            ) : (
              <FileText aria-hidden="true" className="h-4 w-4 shrink-0 text-muted-foreground" />
            )}
            <span className="min-w-0 flex-1 truncate">{entry.name}</span>
            {isFolder ? null : (
              <span className="shrink-0 text-xs text-muted-foreground">{editedLabel(entry.updatedAt)}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}
