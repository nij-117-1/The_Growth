"use client";

// src/features/notes/components/NotesApp.tsx
/**
 * Notes workspace: note list, the open note, and a details panel (outline, backlinks, tags).
 * Notes are Markdown files saved under DATA_DIR/user-data/<user>/notes/ through server actions.
 *
 * Saves are autosaved after a short pause, serialised through one queue, and
 * refused when the file changed on disk (conflict). Phones show the list or the
 * note, never both. Keyboard: Ctrl/⌘+S save now · Ctrl/⌘+O find a note.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { retargetNoteTasks, syncNoteTasks } from "@/features/tools/tasks/actions";
import { dateKey } from "@/features/tools/tasks/lib/dates";
import { cn } from "@/lib/utils";
import {
  createFolderAction,
  createNoteAction,
  createNoteWithContentAction,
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
import { toggleTaskAtLine } from "../lib/markdown-prep";
import type { NoteTemplate } from "../lib/templates";
import { EmptyState } from "./EmptyState";
import { NoteEditor, type NoteEditorHandle } from "./NoteEditor";
import { NoteHeader, type SaveStatus, type ViewMode } from "./NoteHeader";
import { NotesSidebar } from "./NotesSidebar";
import { SearchResults } from "./SearchResults";
import { NotePreview } from "./NotePreview";
import { NoteSidePanel } from "./NoteSidePanel";
import { QuickCapture } from "./QuickCapture";
import { NoteTree, type TreeSort } from "./NoteTree";
import { NameDialog } from "./NameDialog";
import { MoveDialog } from "./MoveDialog";
import { QuickSwitcher } from "./QuickSwitcher";
import { RecentlyDeletedDialog } from "./RecentlyDeletedDialog";
import { ConfirmDialog } from "@/features/tools/tasks/components/ConfirmDialog";

type DialogState = { kind: "newFolder"; folder: string } | { kind: "rename"; path: string } | null;

const AUTOSAVE_MS = 800;
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const UNDO_MS = 10_000;
const NOTICE_MS = 6_000;
const MODE_STORAGE_KEY = "notes.viewMode";
const SORT_STORAGE_KEY = "notes.sort";
const JOURNAL_FOLDER = "Journal";
const RECENT_LIMIT = 8;

const VIEW_MODES: ViewMode[] = ["live", "edit", "split", "preview"];

/** Reads a saved preference. Runs only in the browser, after mount. */
function readStored(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStored(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be blocked; the choice then lasts for this visit only.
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

/** Each open note has its own address, so reload and the Back button keep your place. */
function noteInUrl(): string | null {
  return new URLSearchParams(window.location.search).get("note");
}

/** Steps taken within Notes since the list, kept in the history entry. */
function notesDepth(): number {
  return (window.history.state as { notesDepth?: number } | null)?.notesDepth ?? 0;
}

function setNoteUrl(path: string | null, how: "push" | "replace") {
  if (noteInUrl() === path) return;
  const url = path ? `?${new URLSearchParams({ note: path })}` : window.location.pathname;
  if (how === "push") window.history.pushState({ notesDepth: notesDepth() + 1 }, "", url);
  else window.history.replaceState({ notesDepth: notesDepth() }, "", url);
}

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

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the phone start screen (no note open, no notes yet) sizes to its content instead of a fixed-height box, so nothing is clipped; the start templates show a real example line.
export function NotesApp({ owner }: { owner: string }) {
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
  const [found, setFound] = useState<{ query: string; hits: SearchHit[] } | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [dialog, setDialog] = useState<DialogState>(null);
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [pins, setPins] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<TreeSort>("recent");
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
  /** Changes on each open or reload, so the editor starts with a fresh undo history. */
  const [session, setSession] = useState(0);
  /** Path of a just-created note whose title should be selected. */
  const [freshPath, setFreshPath] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);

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

  const refreshAll = useCallback(async (): Promise<TreeEntry[] | null> => {
    const [tree, idx] = await Promise.all([listNotesAction(), getIndexAction()]);
    if (tree.ok) setEntries(tree.data);
    else setMessage(tree.error);
    if (idx.ok) setIndex(idx.data);
    return tree.ok ? tree.data : null;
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
    async (path: string, history: "push" | "replace" = "push") => {
      if (docRef.current?.path === path) {
        setNoteUrl(path, history);
        if (isNarrowScreen()) setTreeOpen(false);
        return;
      }
      if (!(await flush())) {
        setMessage("Your last changes could not be saved, so the other note was not opened.");
        return;
      }
      const res = await readNoteAction(path);
      if (!res.ok) {
        setMessage(history === "replace" ? "That note could not be opened. It may have been moved or deleted." : res.error);
        setNoteUrl(docRef.current?.path ?? null, "replace");
        return;
      }
      setNoteUrl(res.data.path, history);
      dirtyRef.current = false;
      updateDoc(res.data);
      setSession((n) => n + 1);
      setFreshPath(null);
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
      const tree = await refreshAll();
      // A few top-level folders open on the first visit, so saved notes are visible without a click.
      const topFolders = (tree ?? []).filter((e) => e.kind === "folder" && !e.path.includes("/")).map((e) => e.path);
      if (!cancelled && topFolders.length > 0 && topFolders.length <= 5) {
        setOpenFolders((prev) => (prev.size > 0 ? prev : new Set(topFolders)));
      }
      const pinned = await getPinsAction();
      if (!cancelled && pinned.ok) setPins(pinned.data);
      const savedMode = readStored(MODE_STORAGE_KEY) as ViewMode | null;
      if (!cancelled && savedMode && VIEW_MODES.includes(savedMode)) setMode(savedMode);
      if (!cancelled && readStored(SORT_STORAGE_KEY) === "name") setSortBy("name");
      if (!cancelled) setLoading(false);
      const linked = noteInUrl();
      if (!cancelled && linked) void openNote(linked, "replace");
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshAll, openNote]);

  /** Shows the list with no note open, after saving. */
  const closeNote = useCallback(async () => {
    if (!(await flush())) {
      setMessage("Your last changes could not be saved, so the note was kept open.");
      setNoteUrl(docRef.current?.path ?? null, "replace");
      return;
    }
    docRef.current = null;
    setDoc(null);
    setStatus("saved");
    setTreeOpen(true);
  }, [flush]);

  // Back and Forward.
  useEffect(() => {
    const onPop = () => {
      const path = noteInUrl();
      if (path) void openNote(path, "replace");
      else void closeNote();
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [openNote, closeNote]);

  // Flush a pending save when the page is hidden or closed.
  useEffect(() => {
    const onHide = () => {
      if (dirtyRef.current) void persist();
    };
    // Warn before closing the tab while text is still unsaved.
    const onLeave = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return;
      void persist();
      event.preventDefault();
    };
    window.addEventListener("pagehide", onHide);
    window.addEventListener("beforeunload", onLeave);
    return () => {
      window.removeEventListener("pagehide", onHide);
      window.removeEventListener("beforeunload", onLeave);
    };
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
      if (res.ok) setFound({ query: q, hits: res.data });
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
    setSession((n) => n + 1);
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
      if (newPath !== current.path) {
        updateDoc({ ...current, path: newPath });
        setNoteUrl(newPath, "replace");
      }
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

  function toggleTask(line: number) {
    const next = docRef.current ? toggleTaskAtLine(docRef.current.content, line) : null;
    if (next !== null) handleEdit(next);
  }

  async function copyMarkdown() {
    try {
      await navigator.clipboard.writeText(docRef.current?.content ?? "");
      showNotice("Markdown copied.");
    } catch {
      setMessage("Copying is blocked in this browser. Use “Export as .md” instead.");
    }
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

  /** Creates a note (with optional content), opens it, and returns an error message or null. */
  async function createAndOpen(folder: string, name: string, body?: string): Promise<string | null> {
    if (!(await flush())) return "Save your current note first. Its changes could not be saved.";
    setCreating(true);
    const res = body
      ? await createNoteWithContentAction(folder, name, body)
      : await createNoteAction(folder, name);
    if (!res.ok) {
      setCreating(false);
      return res.error;
    }
    setOpenFolders((prev) => new Set([...prev, ...ancestorsOf(res.data)]));
    setQuery("");
    await refreshAll();
    await openNote(res.data);
    setMode((m) => (m === "preview" ? "live" : m));
    setCreating(false);
    return null;
  }

  /** One click: a blank note in the current folder, with its title ready to type over. */
  async function newNote(folder = currentPath ? parentOf(currentPath) : "", body?: string, name = "Untitled") {
    const before = new Set(notePathsRef.current);
    const err = await createAndOpen(folder, name, body);
    if (err) setMessage(err);
    else if (docRef.current && !before.has(docRef.current.path)) setFreshPath(docRef.current.path);
  }

  /** Opens today's journal note, creating it (and the Journal folder) the first time. */
  async function openToday() {
    const today = dateKey(new Date());
    const path = `${JOURNAL_FOLDER}/${today}.md`;
    if (notePaths.includes(path)) return openNote(path);
    if (!entries.some((e) => e.kind === "folder" && e.path === JOURNAL_FOLDER)) {
      const folder = await createFolderAction("", JOURNAL_FOLDER);
      if (!folder.ok) return setMessage(folder.error);
    }
    const err = await createAndOpen(JOURNAL_FOLDER, today, "## Today\n\n- \n");
    if (err) setMessage(err);
  }

  function startFromTemplate(template: NoteTemplate) {
    const today = dateKey(new Date());
    void newNote("", template.body(today), `${template.name} ${today}`);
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
    setFreshPath(null);
    void retargetNoteTasks(path, res.data.path);
    await applyRemap(path, res.data.path);
    await reportLinks("Renamed", res.data.updatedLinks);
    return null;
  }

  async function reportLinks(done: string, count: number) {
    if (count === 0) return;
    showNotice(`${done}. Links updated in ${count} note${count === 1 ? "" : "s"}.`);
    // The open note may be one of those rewritten.
    if (!dirtyRef.current) await reloadIfChanged();
  }

  async function reloadIfChanged() {
    const current = docRef.current;
    if (!current) return;
    const res = await readNoteAction(current.path);
    if (!res.ok || res.data.mtimeMs === current.mtimeMs || dirtyRef.current) return;
    updateDoc(res.data);
    setSession((n) => n + 1);
  }

  /** Moves an item into a folder. Returns an error message, or null when it worked. */
  async function moveItem(from: string, toFolder: string): Promise<string | null> {
    if (parentOf(from) === toFolder) return null;
    if (!(await flush())) return "Save your current note first. Its changes could not be saved.";
    const res = await moveEntryAction(from, toFolder);
    if (!res.ok) return res.error;
    if (toFolder) setOpenFolders((prev) => new Set([...prev, toFolder]));
    taskSigRef.current.clear();
    void retargetNoteTasks(from, res.data.path);
    await applyRemap(from, res.data.path);
    await reportLinks("Moved", res.data.updatedLinks);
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
    const holdsOpenNote = !!current && (current.path === path || current.path.startsWith(path + "/"));
    // Save first: the trashed copy then has the latest text, and a failed delete loses nothing.
    if (holdsOpenNote && !(await flush())) {
      setMessage("Your last changes could not be saved, so nothing was moved to the trash.");
      return;
    }
    const res = await trashEntryAction(path);
    if (!res.ok) {
      setMessage(res.error);
      return;
    }
    if (holdsOpenNote) {
      dirtyRef.current = false;
      docRef.current = null;
      setDoc(null);
      setStatus("saved");
      setTreeOpen(true);
      setNoteUrl(null, "replace");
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
    writeStored(MODE_STORAGE_KEY, next);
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
    const err = await createAndOpen(folder, target);
    if (err) setMessage(err);
    else showNotice(`Created “${target}” in ${folder || "the top level"}.`);
  }

  useEffect(() => {
    openWikilinkRef.current = (target: string) => void openWikilink(target);
  });

  function jumpToHeading(line: number) {
    // Writing modes show the editor only, so scroll the editor itself.
    if (mode === "edit" || mode === "live") {
      editorHandleRef.current?.scrollToLine(line);
      return;
    }
    previewRef.current
      ?.querySelector<HTMLElement>(`[data-line="${line}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // Stable reference: the editor rebuilds its extensions when this changes, which would close the slash menu.
  const saveNow = useCallback(() => {
    void flush();
  }, [flush]);

  const trimmed = query.trim();
  const hits = found && found.query === trimmed ? found.hits : null;
  const hasNotes = notePaths.length > 0;
  const updatedAt = entries.find((e) => e.path === currentPath)?.updatedAt;
  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const summary = `${words} ${words === 1 ? "word" : "words"}${
    updatedAt ? ` · edited ${new Date(updatedAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}` : ""
  }`;
  const panelProps = {
    outline,
    backlinks,
    tags: tagCounts,
    activeTag,
    tagNotes,
    summary,
    onSelectTag: setActiveTag,
  };
  const writing = mode !== "preview";
  // With no note open and no notes yet, the start screen sets its own height on phones.
  const welcome = !loading && !hasNotes && !doc;

  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        welcome ? "lg:h-[calc(100dvh-11rem)] lg:min-h-[420px]" : "h-[calc(100dvh-11rem)] min-h-[420px] lg:h-[calc(100dvh-11rem)]",
      )}
    >
      {notice ? (
        <div role="status" className="flex items-center justify-between gap-2 rounded-md border px-3 py-1.5 text-sm">
          <span>{notice}</span>
          <Button size="sm" variant="ghost" onClick={() => setNotice(null)}>
            Dismiss
          </Button>
        </div>
      ) : null}

      {status === "conflict" ? (
        <div role="alert" className="flex flex-wrap items-center gap-2 rounded-md border border-destructive/50 bg-destructive/10 p-3 text-sm">
          <span className="flex-1">
            This note changed somewhere else after you opened it. Choose which version to keep.
          </span>
          <Button size="sm" variant="outline" onClick={reloadFromDisk}>
            Use the other version
          </Button>
          <Button size="sm" onClick={keepMyVersion}>
            Keep my version
          </Button>
        </div>
      ) : null}

      {message ? (
        <div role="alert" className="flex items-center justify-between gap-2 rounded-md border border-destructive/50 p-2 text-sm">
          <span className="flex-1">{message}</span>
          {status === "error" ? (
            <Button size="sm" variant="outline" onClick={() => void persist()}>
              Try saving again
            </Button>
          ) : null}
          <Button size="sm" variant="ghost" onClick={() => setMessage(null)}>
            Dismiss
          </Button>
        </div>
      ) : null}

      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col gap-3 lg:grid lg:grid-rows-[minmax(0,1fr)]",
          treeOpen ? "lg:grid-cols-[260px_minmax(0,1fr)]" : "lg:grid-cols-[minmax(0,1fr)]",
          doc && (treeOpen ? "xl:grid-cols-[260px_minmax(0,1fr)_230px]" : "xl:grid-cols-[minmax(0,1fr)_230px]"),
        )}
      >
        <NotesSidebar
          // Phones show the list or the note. With no notes yet, the welcome screen takes over.
          className={cn("flex-1", !treeOpen && "hidden", treeOpen && !loading && !hasNotes && !doc && "max-lg:flex-none")}
          capture={
            <QuickCapture
              owner={owner}
              onSaved={(path) => {
                setOpenFolders((prev) => new Set([...prev, ...ancestorsOf(path)]));
                void refreshAll();
              }}
            />
          }
          query={query}
          onQuery={setQuery}
          busy={creating}
          onNewNote={() => void newNote()}
          onNewFolder={() => setDialog({ kind: "newFolder", folder: currentPath ? parentOf(currentPath) : "" })}
          onToday={() => void openToday()}
          onQuickOpen={() => setSwitcherOpen(true)}
          onTrash={openTrash}
          sortLabel={sortBy === "recent" ? "Sorted by last edit. Sort by name" : "Sorted by name. Sort by last edit"}
          onToggleSort={() => {
            const next = sortBy === "name" ? "recent" : "name";
            setSortBy(next);
            writeStored(SORT_STORAGE_KEY, next);
          }}
          pinned={pins.filter((p) => notePaths.includes(p))}
          currentPath={currentPath}
          onOpenNote={openNote}
        >
          {trimmed ? (
            <SearchResults hits={hits} query={trimmed} onOpen={openNote} />
          ) : loading ? (
            <p role="status" className="px-3 py-4 text-sm text-muted-foreground">Loading notes…</p>
          ) : (
            <NoteTree
              entries={entries}
              selected={currentPath}
              openFolders={openFolders}
              sortBy={sortBy}
              onToggleFolder={handleToggleFolder}
              onOpenNote={openNote}
              onRename={(path) => setDialog({ kind: "rename", path })}
              onDelete={handleDelete}
              onMove={handleDragMove}
              onRequestMove={setMoveTarget}
              onNewNote={(folder) => void newNote(folder)}
            />
          )}
        </NotesSidebar>

        <section
          aria-label="Note"
          className={cn(
            "flex min-h-0 min-w-0 flex-1 flex-col",
            // Phone: the list hides the open note; with no notes the welcome screen shows above the list.
            treeOpen && (doc || hasNotes) && "max-lg:hidden",
            treeOpen && !doc && !hasNotes && "max-lg:order-first",
          )}
        >
          {doc ? (
            <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-lg border">
              <NoteHeader
                path={doc.path}
                status={status}
                mode={mode}
                pinned={pins.includes(doc.path)}
                treeOpen={treeOpen}
                selectTitle={freshPath === doc.path}
                onToggleTree={() => {
                  if (!isNarrowScreen()) setTreeOpen((v) => !v);
                  // On a phone this is "back to the list": the same as the Back button.
                  else if (notesDepth() > 0) window.history.go(-notesDepth());
                  else {
                    setNoteUrl(null, "replace");
                    void closeNote();
                  }
                }}
                onRename={(name) => handleRename(doc.path, name)}
                onTitleDone={() => editorHandleRef.current?.focus()}
                onMode={chooseMode}
                onPin={togglePin}
                onMove={() => setMoveTarget(doc.path)}
                onCopy={copyMarkdown}
                onExport={exportNote}
                onDelete={() => handleDelete(doc.path)}
                onDetails={() => setDetailsOpen(true)}
                onFormat={(kind) => editorHandleRef.current?.format(kind)}
                onDictate={(text) => editorHandleRef.current?.insert(text)}
              />
              <div className={cn("grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)]", mode === "split" && "md:grid-cols-2 md:divide-x")}>
                {writing ? (
                  <div className={cn("min-h-0 min-w-0 overflow-hidden", mode !== "split" && "mx-auto w-full max-w-[80ch]")}>
                    <NoteEditor
                      key={session}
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
                  <div ref={previewRef} className={cn("min-h-0 min-w-0 overflow-auto p-4", mode === "split" && "max-md:hidden")}>
                    {content.trim() ? (
                      <NotePreview content={content} notePath={doc.path} onOpenLink={openWikilink} onToggleTask={toggleTask} />
                    ) : (
                      <p className="text-sm text-muted-foreground">This note is empty. Switch to Write to add something.</p>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          ) : loading ? (
            <p role="status" className="m-auto text-sm text-muted-foreground">Loading notes…</p>
          ) : (
            <EmptyState
              hasNotes={hasNotes}
              busy={creating}
              onNewNote={() => void newNote("")}
              onToday={() => void openToday()}
              onTemplate={startFromTemplate}
            />
          )}
        </section>

        {doc ? (
          <aside aria-label="Note details" className="hidden min-h-0 overflow-auto rounded-lg border p-3 xl:block">
            <NoteSidePanel {...panelProps} onJumpToHeading={jumpToHeading} onOpenNote={openNote} />
          </aside>
        ) : null}
      </div>

      <QuickSwitcher
        open={switcherOpen}
        onOpenChange={setSwitcherOpen}
        notePaths={notePaths}
        recentPaths={recent}
        onPick={openNote}
        onCreate={(name) => void newNote(undefined, undefined, name)}
      />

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
                {...panelProps}
                onJumpToHeading={(line) => {
                  setDetailsOpen(false);
                  jumpToHeading(line);
                }}
                onOpenNote={(path) => {
                  setDetailsOpen(false);
                  void openNote(path);
                }}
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
