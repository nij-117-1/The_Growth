"use client";

// src/features/notes/components/NotesApp.tsx
/**
 * Notes workspace: file tree, Markdown editor with live preview, and a side
 * panel for outline, backlinks and tags. Notes are Markdown files saved under
 * DATA_DIR/user-data/<user>/notes/ through server actions.
 *
 * Saves are autosaved after a short pause, serialised through one queue, and
 * refused when the file changed on disk (conflict). Keyboard:
 *   Ctrl/⌘+S save now · Ctrl/⌘+O open note · F2 rename · Delete move to trash
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Code,
  FilePlus,
  FolderPlus,
  MoreHorizontal,
  Pencil,
  PanelLeft,
  PenLine,
  Printer,
  Search,
  Trash2,
  Columns2,
  Download,
  FolderInput,
  Star,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { VoiceInput } from "@/features/voice";
import { retargetNoteTasks, syncNoteTasks } from "@/features/tools/tasks/actions";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { cn } from "@/lib/utils";
import {
  createFolderAction,
  createNoteAction,
  getIndexAction,
  getPinsAction,
  setPinsAction,
  uploadImageAction,
  listNotesAction,
  listTrashAction,
  moveEntryAction,
  readNoteAction,
  renameEntryAction,
  restoreTrashAction,
  saveNoteAction,
  searchNotesAction,
  trashEntryAction,
} from "../actions/notes";
import type { IndexedNote, NoteDoc, SearchHit, TrashItem, TreeEntry } from "../types";
import { dirOf, parseNoteMeta, relativeFrom, resolveLink } from "../lib/note-meta";
import { applyTaskChecks, parseNoteTasks } from "../lib/note-tasks";
import { NoteEditor, type NoteEditorHandle } from "./NoteEditor";
import { NotePreview } from "./NotePreview";
import { NoteSidePanel } from "./NoteSidePanel";
import { NoteTree, type TreeSort } from "./NoteTree";
import { NameDialog } from "./NameDialog";
import { MoveDialog } from "./MoveDialog";
import { QuickSwitcher } from "./QuickSwitcher";
import { RecentlyDeletedDialog } from "./RecentlyDeletedDialog";
import { ConfirmDialog } from "@/features/tools/tasks/components/ConfirmDialog";

type ViewMode = "edit" | "split" | "preview" | "live";
type SaveStatus = "saved" | "unsaved" | "saving" | "conflict" | "error";
type DialogState =
  | { kind: "newNote"; folder: string }
  | { kind: "newFolder"; folder: string }
  | { kind: "rename"; path: string }
  | null;

const AUTOSAVE_MS = 800;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const UNDO_MS = 10_000;
const NOTICE_MS = 6_000;
const MODE_STORAGE_KEY = "notes.viewMode";
const RECENT_LIMIT = 8;

/** The four view modes, with the explanation shown under the toolbar. */
const VIEW_MODES: { value: ViewMode; label: string; icon: LucideIcon; hint: string }[] = [
  { value: "live", label: "Live", icon: PenLine, hint: "Write with formatting shown as you type. Ctrl+click a [[link]] to open it." },
  { value: "edit", label: "Source", icon: Code, hint: "Plain Markdown text, with no formatting shown." },
  { value: "split", label: "Split", icon: Columns2, hint: "Markdown on the left, a rendered copy on the right." },
  { value: "preview", label: "Reading", icon: BookOpen, hint: "Read-only rendered note. Good for reviewing a finished note." },
];

/** Reads the mode chosen last time. Runs only in the browser, after mount. */
function readStoredMode(): ViewMode | null {
  try {
    const value = window.localStorage.getItem(MODE_STORAGE_KEY);
    return VIEW_MODES.some((m) => m.value === value) ? (value as ViewMode) : null;
  } catch {
    return null;
  }
}

/** Phones and tablets show one column; the tree is collapsed there when a note opens. */
function isNarrowScreen(): boolean {
  return window.matchMedia("(max-width: 1023px)").matches;
}

/** Print styles: show only the rendered note, not the app chrome. */
const PRINT_CSS = `
@media print {
  body * { visibility: hidden !important; }
  #notes-print-area, #notes-print-area * { visibility: visible !important; }
  #notes-print-area { position: absolute; inset: 0 auto auto 0; width: 100%; padding: 16px; }
}`;

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result);
      resolve(result.slice(result.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

const STATUS_TEXT: Record<SaveStatus, string> = {
  saved: "All changes saved",
  unsaved: "Unsaved changes",
  saving: "Saving…",
  conflict: "Changed on disk",
  error: "Could not save",
};

/** Folder paths for a note path, e.g. "a/b/c.md" -> ["a", "a/b"]. */
function ancestorsOf(path: string): string[] {
  const parts = path.split("/").slice(0, -1);
  return parts.map((_, i) => parts.slice(0, i + 1).join("/"));
}

/** Rewrites a path after its parent folder or the item itself was renamed or moved. */
function remapPath(path: string, from: string, to: string): string {
  if (path === from) return to;
  if (path.startsWith(from + "/")) return to + path.slice(from.length);
  return path;
}

function parentOf(path: string): string {
  const i = path.lastIndexOf("/");
  return i === -1 ? "" : path.slice(0, i);
}

export function NotesApp() {
  const [entries, setEntries] = useState<TreeEntry[]>([]);
  const [index, setIndex] = useState<IndexedNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [openFolders, setOpenFolders] = useState<Set<string>>(new Set());
  const [doc, setDoc] = useState<NoteDoc | null>(null);
  const [status, setStatus] = useState<SaveStatus>("saved");
  const [conflictMtime, setConflictMtime] = useState<number | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [mode, setMode] = useState<ViewMode>("live");
  const [treeOpen, setTreeOpen] = useState(true);
  const [query, setQuery] = useState("");
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [pins, setPins] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<TreeSort>("name");
  const [recent, setRecent] = useState<string[]>([]);
  /** Path of the note or folder whose "Move to" dialog is open. */
  const [moveTarget, setMoveTarget] = useState<string | null>(null);
  const [trashOpen, setTrashOpen] = useState(false);
  const [trashItems, setTrashItems] = useState<TrashItem[]>([]);
  /** The last delete, kept for a short time so it can be undone. */
  const [undo, setUndo] = useState<{ id: string; label: string } | null>(null);
  const [trashRequest, setTrashRequest] = useState<{ path: string; label: string; isFolder: boolean } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  // Refs hold the values that autosave and the save queue read, so they are never stale.
  const docRef = useRef<NoteDoc | null>(null);
  const dirtyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queueRef = useRef<Promise<unknown>>(Promise.resolve());
  const previewRef = useRef<HTMLDivElement>(null);
  const editorHandleRef = useRef<NoteEditorHandle | null>(null);
  /** Last to-do list sent to Tasks for each note, so an unchanged note is not synced twice. */
  const taskSigRef = useRef(new Map<string, string>());
  const syncTasksRef = useRef<(path: string, content: string) => Promise<void>>(async () => undefined);
  const openWikilinkRef = useRef<(target: string) => void>(() => undefined);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const notePaths = useMemo(
    () => entries.filter((e) => e.kind === "note").map((e) => e.path),
    [entries],
  );
  const notePathsRef = useRef<string[]>([]);
  useEffect(() => {
    notePathsRef.current = notePaths;
  }, [notePaths]);
  const getNotePaths = useCallback(() => notePathsRef.current, []);
  const onOpenLink = useCallback((target: string) => openWikilinkRef.current(target), []);

  const currentPath = doc?.path ?? null;
  const content = doc?.content ?? "";

  const outline = useMemo(() => (doc ? parseNoteMeta(content).headings : []), [doc, content]);

  const backlinks = useMemo(() => {
    if (!currentPath) return [];
    return index
      .filter((n) => n.path !== currentPath && n.links.some((l) => resolveLink(l, notePaths) === currentPath))
      .map((n) => n.path);
  }, [currentPath, index, notePaths]);

  const tagCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const note of index) for (const tag of note.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
    return Array.from(counts, ([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count);
  }, [index]);

  const tagNotes = useMemo(
    () => (activeTag ? index.filter((n) => n.tags.includes(activeTag)).map((n) => n.path) : []),
    [activeTag, index],
  );

  const refreshAll = useCallback(async () => {
    const [tree, idx] = await Promise.all([listNotesAction(), getIndexAction()]);
    if (tree.ok) setEntries(tree.data);
    else setMessage(tree.error);
    if (idx.ok) setIndex(idx.data);
  }, []);

  function updateDoc(next: NoteDoc) {
    docRef.current = next;
    setDoc(next);
  }

  /** Saves the open note if it has changes. Calls are queued so they never overlap. */
  const persist = useCallback((): Promise<boolean> => {
    const run = queueRef.current.then(async (): Promise<boolean> => {
      const current = docRef.current;
      if (!current || !dirtyRef.current) return true;
      const snapshot = current.content;
      setStatus("saving");
      const res = await saveNoteAction({
        path: current.path,
        content: snapshot,
        expectedMtimeMs: current.mtimeMs,
      });
      if (!res.ok) {
        setStatus("error");
        setMessage(res.error);
        return false;
      }
      if (!res.data.ok) {
        setConflictMtime(res.data.mtimeMs);
        setStatus("conflict");
        return false;
      }
      const latest = docRef.current;
      if (latest && latest.path === current.path) {
        updateDoc({ ...latest, mtimeMs: res.data.mtimeMs });
        if (latest.content === snapshot) {
          dirtyRef.current = false;
          setStatus("saved");
          setMessage(null);
          void syncTasksRef.current(current.path, snapshot);
        } else {
          setStatus("unsaved");
        }
      }
      void refreshAll();
      return true;
    });
    queueRef.current = run.catch(() => undefined);
    return run;
  }, [refreshAll]);

  const scheduleSave = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      void persist();
    }, AUTOSAVE_MS);
  }, [persist]);

  /**
   * Sends the note's keyed to-do lines to Tasks. If a task was completed or reopened in the
   * Tasks app, the answer says which boxes to change; they are applied to the open note
   * only when it has no unsaved edits, otherwise the next save syncs again.
   */
  const syncTasks = useCallback(
    async (path: string, noteContent: string) => {
      const items = parseNoteTasks(noteContent).flatMap((t) =>
        t.key ? [{ key: t.key, text: t.text, checked: t.checked }] : [],
      );
      if (items.length === 0) return;
      const signature = JSON.stringify(items);
      if (taskSigRef.current.get(path) === signature) return;
      const res = await syncNoteTasks({ path, items, today: dateKey(new Date()) });
      if (!res.ok) return;
      taskSigRef.current.set(path, signature);
      if (res.data.noteUpdates.length === 0) return;
      taskSigRef.current.delete(path);
      const current = docRef.current;
      if (!current || current.path !== path || dirtyRef.current) return;
      const next = applyTaskChecks(current.content, res.data.noteUpdates);
      if (next === current.content) return;
      updateDoc({ ...current, content: next });
      dirtyRef.current = true;
      setStatus("unsaved");
      scheduleSave();
    },
    [scheduleSave],
  );
  useEffect(() => {
    syncTasksRef.current = syncTasks;
  }, [syncTasks]);

  /** Saves pending changes now. Returns false if the save did not succeed. */
  const flush = useCallback(async (): Promise<boolean> => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (!dirtyRef.current) return true;
    return persist();
  }, [persist]);

  const openNote = useCallback(
    async (path: string) => {
      if (docRef.current?.path === path) return;
      if (!(await flush())) {
        setMessage("Your last changes could not be saved, so the other note was not opened.");
        return;
      }
      const res = await readNoteAction(path);
      if (!res.ok) {
        setMessage(res.error);
        return;
      }
      dirtyRef.current = false;
      updateDoc(res.data);
      setStatus("saved");
      setConflictMtime(null);
      setMessage(null);
      setRecent((prev) => [res.data.path, ...prev.filter((p) => p !== res.data.path)].slice(0, RECENT_LIMIT));
      // On phones the file list would cover the note, so it closes once a note is open.
      if (isNarrowScreen()) setTreeOpen(false);
      // Catch up with tasks that were completed or edited in the Tasks app.
      taskSigRef.current.delete(res.data.path);
      void syncTasksRef.current(res.data.path, res.data.content);
      setOpenFolders((prev) => {
        const next = new Set(prev);
        ancestorsOf(path).forEach((f) => next.add(f));
        return next;
      });
    },
    [flush],
  );

  // Initial load: refresh the tree and open the first note if there is one.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      await refreshAll();
      const pinned = await getPinsAction();
      if (!cancelled && pinned.ok) setPins(pinned.data);
      const savedMode = readStoredMode();
      if (!cancelled && savedMode) setMode(savedMode);
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshAll]);

  // Flush a pending save when the page is hidden or closed.
  useEffect(() => {
    const onHide = () => {
      if (dirtyRef.current) void persist();
    };
    window.addEventListener("pagehide", onHide);
    return () => window.removeEventListener("pagehide", onHide);
  }, [persist]);

  // Global shortcut: Ctrl/⌘+O opens the quick switcher.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "o") {
        event.preventDefault();
        setSwitcherOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Full-text search, debounced.
  useEffect(() => {
    const q = query.trim();
    if (!q) return;
    const t = setTimeout(async () => {
      const res = await searchNotesAction(q);
      if (res.ok) setHits(res.data);
      else setMessage(res.error);
    }, 250);
    return () => clearTimeout(t);
  }, [query]);

  function handleEdit(value: string) {
    if (!docRef.current) return;
    updateDoc({ ...docRef.current, content: value });
    dirtyRef.current = true;
    setStatus("unsaved");
    scheduleSave();
  }

  async function reloadFromDisk() {
    const current = docRef.current;
    if (!current) return;
    const res = await readNoteAction(current.path);
    if (!res.ok) {
      setMessage(res.error);
      return;
    }
    dirtyRef.current = false;
    updateDoc(res.data);
    setConflictMtime(null);
    setStatus("saved");
    setMessage(null);
  }

  function keepMyVersion() {
    const current = docRef.current;
    if (!current || conflictMtime === null) return;
    updateDoc({ ...current, mtimeMs: conflictMtime });
    dirtyRef.current = true;
    setConflictMtime(null);
    void persist();
  }

  /** Applies a rename or move to the open note and the open folders, then refreshes the tree. */
  async function applyRemap(from: string, to: string) {
    const current = docRef.current;
    if (current) {
      const newPath = remapPath(current.path, from, to);
      if (newPath !== current.path) updateDoc({ ...current, path: newPath });
    }
    setOpenFolders((prev) => new Set(Array.from(prev, (f) => remapPath(f, from, to))));
    setRecent((prev) => prev.map((p) => remapPath(p, from, to)));
    const remapped = pins.map((p) => remapPath(p, from, to));
    if (remapped.some((p, i) => p !== pins[i])) {
      setPins(remapped);
      void setPinsAction(remapped);
    }
    await refreshAll();
  }

  async function togglePin() {
    const path = docRef.current?.path;
    if (!path) return;
    const next = pins.includes(path) ? pins.filter((p) => p !== path) : [...pins, path];
    setPins(next);
    const res = await setPinsAction(next);
    if (!res.ok) setMessage(res.error);
  }

  /** Stores a pasted or dropped image and returns the Markdown path relative to the open note. */
  const uploadImage = useCallback(async (file: File): Promise<string | null> => {
    const current = docRef.current;
    if (!current) return null;
    if (file.size > MAX_UPLOAD_BYTES) {
      setMessage("Images must be 5 MB or smaller.");
      return null;
    }
    const base64 = await fileToBase64(file);
    const res = await uploadImageAction({ name: file.name, mime: file.type, base64 });
    if (!res.ok) {
      setMessage(res.error);
      return null;
    }
    return relativeFrom(dirOf(current.path), res.data);
  }, []);

  /** Downloads the open note as a .md file, including any unsaved edits. */
  function exportNote() {
    const current = docRef.current;
    if (!current) return;
    const name = current.path.split("/").pop() ?? "note.md";
    const blob = new Blob([current.content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function handleCreateNote(folder: string, name: string): Promise<string | null> {
    if (!(await flush())) return "Save your current note first. Its changes could not be saved.";
    const res = await createNoteAction(folder, name);
    if (!res.ok) return res.error;
    setOpenFolders((prev) => new Set([...prev, ...ancestorsOf(res.data), ...(folder ? [folder] : [])]));
    await refreshAll();
    await openNote(res.data);
    setMode((m) => (m === "preview" ? "live" : m));
    return null;
  }

  async function handleCreateFolder(parent: string, name: string): Promise<string | null> {
    const res = await createFolderAction(parent, name);
    if (!res.ok) return res.error;
    setOpenFolders((prev) => new Set([...prev, ...ancestorsOf(res.data + "/x")]));
    await refreshAll();
    return null;
  }

  async function handleRename(path: string, name: string): Promise<string | null> {
    if (!(await flush())) return "Save your current note first. Its changes could not be saved.";
    const res = await renameEntryAction(path, name);
    if (!res.ok) return res.error;
    taskSigRef.current.clear();
    void retargetNoteTasks(path, res.data);
    await applyRemap(path, res.data);
    return null;
  }

  /** Moves an item into a folder. Returns an error message, or null when it worked. */
  async function moveItem(from: string, toFolder: string): Promise<string | null> {
    if (parentOf(from) === toFolder) return null;
    if (!(await flush())) return "Save your current note first. Its changes could not be saved.";
    const res = await moveEntryAction(from, toFolder);
    if (!res.ok) return res.error;
    if (toFolder) setOpenFolders((prev) => new Set([...prev, toFolder]));
    taskSigRef.current.clear();
    void retargetNoteTasks(from, res.data);
    await applyRemap(from, res.data);
    return null;
  }

  /** Drag-and-drop move. Errors go to the banner because there is no dialog open. */
  function handleDragMove(from: string, toFolder: string) {
    void moveItem(from, toFolder).then((err) => {
      if (err) setMessage(err);
    });
  }

  function showNotice(text: string) {
    setNotice(text);
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    noticeTimerRef.current = setTimeout(() => setNotice(null), NOTICE_MS);
  }

  /** Asks first, with a named confirm. The move to trash happens in trashPath after the user confirms. */
  function handleDelete(path: string) {
    const isFolder = entries.some((e) => e.path === path && e.kind === "folder");
    const label = path.split("/").pop()?.replace(/\.md$/i, "") ?? path;
    setTrashRequest({ path, label, isFolder });
  }

  async function trashPath(path: string, label: string) {
    const current = docRef.current;
    if (current && (current.path === path || current.path.startsWith(path + "/"))) {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = null;
      dirtyRef.current = false;
      docRef.current = null;
      setDoc(null);
      setStatus("saved");
    }
    const res = await trashEntryAction(path);
    if (!res.ok) {
      setMessage(res.error);
      return;
    }
    setOpenFolders((prev) => new Set(Array.from(prev).filter((f) => f !== path && !f.startsWith(path + "/"))));
    setRecent((prev) => prev.filter((p) => p !== path && !p.startsWith(path + "/")));
    const kept = pins.filter((p) => p !== path && !p.startsWith(path + "/"));
    if (kept.length !== pins.length) {
      setPins(kept);
      void setPinsAction(kept);
    }
    setUndo({ id: res.data, label });
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => setUndo(null), UNDO_MS);
    await refreshAll();
  }

  /** Puts a trashed item back. Returns its new path, or an error. */
  async function restoreFromTrash(id: string): Promise<{ ok: true; path: string } | { ok: false; error: string }> {
    const res = await restoreTrashAction(id);
    if (!res.ok) return { ok: false, error: res.error };
    await refreshAll();
    return { ok: true, path: res.data };
  }

  async function undoDelete() {
    const pending = undo;
    if (!pending) return;
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    setUndo(null);
    const res = await restoreFromTrash(pending.id);
    if (!res.ok) {
      setMessage(res.error);
      return;
    }
    showNotice(`Restored “${pending.label}”. It is back in the file list.`);
  }

  async function openTrash() {
    const res = await listTrashAction();
    if (!res.ok) {
      setMessage(res.error);
      return;
    }
    setTrashItems(res.data);
    setTrashOpen(true);
  }

  /** Switches the view and remembers the choice for next time. */
  function chooseMode(next: ViewMode) {
    setMode(next);
    try {
      window.localStorage.setItem(MODE_STORAGE_KEY, next);
    } catch {
      // Storage can be blocked; the choice then lasts for this visit only.
    }
  }

  function handleToggleFolder(path: string) {
    setOpenFolders((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }

  async function openWikilink(target: string) {
    const existing = resolveLink(target, notePaths);
    if (existing) {
      await openNote(existing);
      return;
    }
    // A missing link creates the note next to the open note, and says where it went.
    const folder = currentPath ? parentOf(currentPath) : "";
    const err = await handleCreateNote(folder, target);
    if (err) setMessage(err);
    else showNotice(`Created “${target}” in ${folder || "the top level"}.`);
  }

  useEffect(() => {
    openWikilinkRef.current = (target: string) => void openWikilink(target);
  });

  function jumpToHeading(slug: string) {
    // Live and Source show the editor only, so scroll the editor itself.
    if ((mode === "edit" || mode === "live") && editorHandleRef.current?.scrollToHeading(slug)) return;
    if (mode === "edit" || mode === "live") setMode("split");
    setTimeout(() => {
      const target = previewRef.current?.querySelector<HTMLElement>(`[id="${CSS.escape(slug)}"]`);
      target?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  // Stable reference: the editor rebuilds its extensions when this changes, which would close the slash menu.
  const saveNow = useCallback(() => {
    void flush();
  }, [flush]);

  const selectedForTree = currentPath;
  const statusText = STATUS_TEXT[status];

  return (
    <div className="flex min-h-[560px] flex-col gap-3 lg:h-[calc(100dvh-9rem)]">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 sm:min-h-0"
          aria-pressed={treeOpen}
          onClick={() => setTreeOpen((v) => !v)}
        >
          <PanelLeft aria-hidden="true" className="h-4 w-4" />
          {treeOpen ? "Hide files" : "Show files"}
        </Button>

        <div role="group" aria-label="View mode" className="flex rounded-md border">
          {VIEW_MODES.map(({ value, label, icon: Icon, hint }) => (
            <button
              key={value}
              type="button"
              title={hint}
              aria-pressed={mode === value}
              onClick={() => chooseMode(value)}
              className={cn(
                "flex min-h-11 items-center gap-1.5 px-3 py-1.5 text-sm first:rounded-l-md last:rounded-r-md focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0",
                mode === value ? "bg-accent font-medium text-accent-foreground" : "hover:bg-muted",
              )}
            >
              <Icon aria-hidden="true" className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 sm:min-h-0"
          onClick={() => setSwitcherOpen(true)}
        >
          Open note <kbd className="ml-1 rounded border px-1 text-xs">Ctrl O</kbd>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 sm:min-h-0"
          aria-pressed={!!currentPath && pins.includes(currentPath)}
          disabled={!currentPath}
          onClick={togglePin}
        >
          <Star aria-hidden="true" className={cn("h-4 w-4", currentPath && pins.includes(currentPath) ? "fill-current" : "")} />
          {currentPath && pins.includes(currentPath) ? "Unpin" : "Pin"}
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button type="button" variant="outline" size="sm" className="min-h-11 sm:min-h-0" disabled={!currentPath}>
              <MoreHorizontal aria-hidden="true" className="h-4 w-4" />
              More
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem onSelect={() => currentPath && setMoveTarget(currentPath)}>
              <FolderInput aria-hidden="true" className="h-4 w-4" />
              Move to folder…
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={exportNote}>
              <Download aria-hidden="true" className="h-4 w-4" />
              Export as .md
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={() => window.print()}>
              <Printer aria-hidden="true" className="h-4 w-4" />
              Print or save as PDF
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onSelect={() => currentPath && handleDelete(currentPath)}
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
              Move to trash
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        {doc ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="min-h-11 sm:min-h-0 xl:hidden"
            onClick={() => setDetailsOpen(true)}
          >
            Details
          </Button>
        ) : null}

        <div className="ml-auto flex min-w-0 items-center gap-3">
          <span aria-live="polite" className={cn("text-sm", status === "error" || status === "conflict" ? "text-destructive" : "text-muted-foreground")}>
            {statusText}
          </span>
          {currentPath ? (
            <span className="max-w-[40ch] truncate text-sm text-muted-foreground" title={currentPath}>
              {currentPath.replace(/\.md$/i, "")}
            </span>
          ) : null}
        </div>
      </div>

      <p className="-mt-1 hidden text-xs text-muted-foreground sm:block">
        {VIEW_MODES.find((m) => m.value === mode)?.label}: {VIEW_MODES.find((m) => m.value === mode)?.hint}
      </p>

      {notice ? (
        <div role="status" className="flex items-start justify-between gap-2 rounded-md border p-3 text-sm">
          <span>{notice}</span>
          <Button size="sm" variant="ghost" onClick={() => setNotice(null)}>
            Dismiss
          </Button>
        </div>
      ) : null}

      {status === "conflict" ? (
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm">
          <span className="flex-1">
            This note changed on disk after you opened it. Choose which version to keep.
          </span>
          <Button size="sm" variant="outline" onClick={reloadFromDisk}>
            Reload from disk
          </Button>
          <Button size="sm" onClick={keepMyVersion}>
            Keep my version
          </Button>
        </div>
      ) : null}

      {message ? (
        <div role="alert" className="flex items-start justify-between gap-2 rounded-md border p-3 text-sm">
          <span>{message}</span>
          <Button size="sm" variant="ghost" onClick={() => setMessage(null)}>
            Dismiss
          </Button>
        </div>
      ) : null}

      <div
        className={cn(
          "grid min-h-0 flex-1 gap-3",
          treeOpen
            ? "lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_230px]"
            : "xl:grid-cols-[minmax(0,1fr)_230px]",
        )}
      >
        {treeOpen ? (
          <aside aria-label="Notes browser" className="flex max-h-[35dvh] min-h-0 flex-col rounded-lg border lg:max-h-none">
            <div className="flex items-center gap-1 border-b p-2">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-11 sm:size-8"
                aria-label="New note"
                title="New note"
                onClick={() => setDialog({ kind: "newNote", folder: currentPath ? parentOf(currentPath) : "" })}
              >
                <FilePlus aria-hidden="true" className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-11 sm:size-8"
                aria-label="New folder"
                title="New folder"
                onClick={() => setDialog({ kind: "newFolder", folder: currentPath ? parentOf(currentPath) : "" })}
              >
                <FolderPlus aria-hidden="true" className="h-4 w-4" />
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-11 sm:size-8"
                aria-label="Rename open note"
                title="Rename open note"
                disabled={!currentPath}
                onClick={() => currentPath && setDialog({ kind: "rename", path: currentPath })}
              >
                <Pencil aria-hidden="true" className="h-4 w-4" />
              </Button>
            </div>

            {pins.some((p) => notePaths.includes(p)) ? (
              <div className="border-b p-2">
                <p className="px-1 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Pinned</p>
                <ul aria-label="Pinned notes" className="space-y-0.5">
                  {pins.filter((p) => notePaths.includes(p)).map((path) => (
                    <li key={path}>
                      <button
                        type="button"
                        onClick={() => openNote(path)}
                        aria-current={path === currentPath ? "true" : undefined}
                        className={cn(
                          "flex w-full items-center gap-1.5 truncate rounded px-1 py-1 text-left text-sm focus-visible:ring-2 focus-visible:ring-ring",
                          path === currentPath ? "bg-accent font-medium" : "hover:bg-muted",
                        )}
                      >
                        <Star aria-hidden="true" className="h-3 w-3 shrink-0 fill-current text-warning" />
                        <span className="truncate">{path.replace(/\.md$/i, "")}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="border-b p-2">
              <label htmlFor="notes-search" className="sr-only">
                Search note contents
              </label>
              <div className="relative">
                <Search aria-hidden="true" className="pointer-events-none absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <VoiceInput
                  id="notes-search"
                  type="search"
                  value={query}
                  placeholder="Search notes"
                  onChange={(e) => setQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
            </div>

            {query.trim() ? null : (
              <div className="flex justify-end border-b px-2 py-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  className="min-h-11 sm:min-h-0"
                  onClick={() => setSortBy((s) => (s === "name" ? "recent" : "name"))}
                >
                  Sort by: {sortBy === "recent" ? "recently edited" : "name"}
                </Button>
              </div>
            )}

            <div className="min-h-0 flex-1 overflow-auto p-1">
              {query.trim() ? (
                <SearchResults hits={hits} query={query} onOpen={openNote} />
              ) : loading ? (
                <p className="px-3 py-4 text-sm text-muted-foreground">Loading notes…</p>
              ) : (
                <NoteTree
                  entries={entries}
                  selected={selectedForTree}
                  openFolders={openFolders}
                  sortBy={sortBy}
                  onToggleFolder={handleToggleFolder}
                  onOpenNote={openNote}
                  onRename={(path) => setDialog({ kind: "rename", path })}
                  onDelete={handleDelete}
                  onMove={handleDragMove}
                  onRequestMove={setMoveTarget}
                />
              )}
            </div>
            <div className="space-y-1 border-t p-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="min-h-11 w-full justify-start sm:min-h-0"
                onClick={openTrash}
              >
                <Trash2 aria-hidden="true" className="h-4 w-4" />
                Open trash
              </Button>
              <details className="px-2 text-xs text-muted-foreground">
                <summary className="cursor-pointer py-1 focus-visible:ring-2 focus-visible:ring-ring">
                  Keyboard shortcuts
                </summary>
                <ul className="space-y-0.5 pb-1 pl-1">
                  <li>Arrow keys move, Enter opens</li>
                  <li>F2 renames, M moves, Delete trashes</li>
                  <li>Ctrl/⌘+S saves now, Ctrl/⌘+O opens a note</li>
                  <li>Drag an item onto a folder to move it</li>
                </ul>
              </details>
            </div>
          </aside>
        ) : null}

        <section aria-label="Editor" className="flex min-h-[320px] min-w-0 flex-col">
          {doc ? (
            <div
              className={cn(
                "grid min-h-0 flex-1 gap-3",
                // Source and Live: cap the line length on wide screens. Split and Reading fill their panes.
                mode === "split" ? "md:grid-cols-2" : mode === "preview" ? "" : "mx-auto w-full max-w-[90ch]",
              )}
            >
              {mode !== "preview" ? (
                <div className="flex min-h-[300px] min-w-0 flex-col overflow-hidden rounded-lg border">
                  <NoteEditor
                    value={content}
                    onChange={handleEdit}
                    onSave={saveNow}
                    live={mode === "live"}
                    onImage={uploadImage}
                    onOpenLink={onOpenLink}
                    getNotePaths={getNotePaths}
                    handleRef={editorHandleRef}
                  />
                </div>
              ) : null}
              {mode === "split" || mode === "preview" ? (
                <div ref={previewRef} className="min-h-[300px] min-w-0 overflow-auto rounded-lg border p-4">
                  <NotePreview content={content} notePath={doc.path} onOpenLink={openWikilink} />
                </div>
              ) : null}
            </div>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-dashed p-8 text-center">
              <Code aria-hidden="true" className="h-8 w-8 text-muted-foreground" />
              <p className="text-muted-foreground">Select a note, or create one to start writing in Markdown.</p>
              <Button type="button" onClick={() => setDialog({ kind: "newNote", folder: "" })}>
                <FilePlus aria-hidden="true" className="mr-2 h-4 w-4" />
                New note
              </Button>
            </div>
          )}
        </section>

        <aside aria-label="Note details" className="hidden min-h-0 overflow-auto rounded-lg border p-3 xl:block">
          {doc ? (
            <NoteSidePanel
              outline={outline}
              backlinks={backlinks}
              tags={tagCounts}
              activeTag={activeTag}
              tagNotes={tagNotes}
              onJumpToHeading={jumpToHeading}
              onOpenNote={openNote}
              onSelectTag={setActiveTag}
            />
          ) : (
            <p className="text-sm text-muted-foreground">Outline, backlinks and tags appear here when a note is open.</p>
          )}
        </aside>
      </div>

      <QuickSwitcher
        open={switcherOpen}
        onOpenChange={setSwitcherOpen}
        notePaths={notePaths}
        recentPaths={recent}
        onPick={openNote}
      />

      {dialog?.kind === "newNote" ? (
        <NameDialog
          open
          title="New note"
          description={dialog.folder ? `Created in “${dialog.folder}”.` : "Created in the top level of your notes."}
          initialValue="Untitled"
          submitLabel="Create note"
          onOpenChange={(open) => !open && setDialog(null)}
          onSubmit={async (name) => {
            const err = await handleCreateNote(dialog.folder, name);
            if (!err) setDialog(null);
            return err;
          }}
        />
      ) : null}
      {dialog?.kind === "newFolder" ? (
        <NameDialog
          open
          title="New folder"
          description={dialog.folder ? `Created in “${dialog.folder}”.` : "Created in the top level of your notes."}
          initialValue="New folder"
          submitLabel="Create folder"
          onOpenChange={(open) => !open && setDialog(null)}
          onSubmit={async (name) => {
            const err = await handleCreateFolder(dialog.folder, name);
            if (!err) setDialog(null);
            return err;
          }}
        />
      ) : null}
      {dialog?.kind === "rename" ? (
        <NameDialog
          open
          title="Rename"
          description="Use a plain name. Notes keep their .md extension."
          initialValue={dialog.path.split("/").pop()?.replace(/\.md$/i, "") ?? ""}
          submitLabel="Rename"
          onOpenChange={(open) => !open && setDialog(null)}
          onSubmit={async (name) => {
            const err = await handleRename(dialog.path, name);
            if (!err) setDialog(null);
            return err;
          }}
        />
      ) : null}

      {moveTarget ? (
        <MoveDialog
          itemPath={moveTarget}
          folders={entries.filter((e) => e.kind === "folder").map((e) => e.path)}
          onOpenChange={(open) => !open && setMoveTarget(null)}
          onSubmit={async (folder) => {
            const err = await moveItem(moveTarget, folder);
            if (!err) setMoveTarget(null);
            return err;
          }}
        />
      ) : null}

      <ConfirmDialog
        open={trashRequest !== null}
        onOpenChange={(open) => !open && setTrashRequest(null)}
        title={trashRequest ? `Move “${trashRequest.label}” to the trash?` : "Move to the trash?"}
        description={
          trashRequest?.isFolder
            ? "The folder and everything in it will move to the trash. You can restore it from Recently deleted."
            : "The note will move to the trash. You can restore it from Recently deleted."
        }
        confirmLabel="Move to trash"
        onConfirm={() => {
          const req = trashRequest;
          setTrashRequest(null);
          if (req) void trashPath(req.path, req.label);
        }}
      />

      {trashOpen ? (
        <RecentlyDeletedDialog
          items={trashItems}
          onOpenChange={(open) => !open && setTrashOpen(false)}
          onRestore={async (id) => {
            const res = await restoreFromTrash(id);
            if (!res.ok) return res.error;
            setTrashItems((prev) => prev.filter((item) => item.id !== id));
            showNotice(`Restored “${res.path.split("/").pop()?.replace(/\.md$/i, "") ?? res.path}”.`);
            return null;
          }}
        />
      ) : null}

      {undo ? (
        <div
          role="status"
          className="fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-3 rounded-md border bg-popover p-3 text-sm text-popover-foreground shadow-lg sm:inset-x-auto sm:bottom-6 sm:left-1/2 sm:w-max sm:max-w-md sm:-translate-x-1/2"
        >
          <span className="min-w-0 truncate">Moved “{undo.label}” to the trash.</span>
          <Button size="sm" variant="outline" className="min-h-11 shrink-0 sm:min-h-0" onClick={undoDelete}>
            Undo
          </Button>
        </div>
      ) : null}

      <Sheet open={detailsOpen} onOpenChange={setDetailsOpen}>
        <SheetContent side="bottom" className="max-h-[80dvh] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Note details</SheetTitle>
            <SheetDescription>Outline, backlinks and tags for the open note.</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">
            {doc ? (
              <NoteSidePanel
                outline={outline}
                backlinks={backlinks}
                tags={tagCounts}
                activeTag={activeTag}
                tagNotes={tagNotes}
                onJumpToHeading={(slug) => {
                  setDetailsOpen(false);
                  jumpToHeading(slug);
                }}
                onOpenNote={(path) => {
                  setDetailsOpen(false);
                  void openNote(path);
                }}
                onSelectTag={setActiveTag}
              />
            ) : null}
          </div>
        </SheetContent>
      </Sheet>

      {/* Hidden on screen. Only this note is shown when the browser prints the page. */}
      <style>{PRINT_CSS}</style>
      <div id="notes-print-area" className="hidden print:block">
        {doc ? (
          <>
            <h1 className="mb-4 text-2xl font-bold">{currentPath?.split("/").pop()?.replace(/\.md$/i, "")}</h1>
            <NotePreview content={content} notePath={doc.path} onOpenLink={() => undefined} />
          </>
        ) : null}
      </div>
    </div>
  );
}

function SearchResults({
  hits,
  query,
  onOpen,
}: {
  hits: SearchHit[];
  query: string;
  onOpen: (path: string) => void;
}) {
  if (hits.length === 0) {
    return <p className="px-3 py-4 text-sm text-muted-foreground">No notes match “{query}”.</p>;
  }
  return (
    <ul aria-label="Search results" className="space-y-1 p-1">
      {hits.map((hit) => (
        <li key={hit.path}>
          <button
            type="button"
            onClick={() => onOpen(hit.path)}
            className="w-full rounded-md px-2 py-1.5 text-left hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="block truncate text-sm font-medium">{hit.path.replace(/\.md$/i, "")}</span>
            {hit.snippet ? <span className="block truncate text-xs text-muted-foreground">{hit.snippet}</span> : null}
          </button>
        </li>
      ))}
    </ul>
  );
}
