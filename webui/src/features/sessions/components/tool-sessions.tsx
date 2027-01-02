// src/features/sessions/components/tool-sessions.tsx
/**
 * Wraps a tool page so the user can keep several named sessions of it, stored
 * on the server for the signed-in account (so they follow the user to any
 * device).
 *
 * - Children render once the active session has loaded, and are remounted
 *   when the session changes, so each session has isolated state.
 * - Persistence hooks read `useSessionScope()`; inside this wrapper their
 *   storage is the server session instead of the browser.
 * - When the tab becomes visible again, the session is re-read, so edits made
 *   on another device appear (only when this device has nothing unsaved).
 * - If the server cannot be reached the page still works, saving to this
 *   device only, with a visible notice.
 */
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SessionList } from "./session-list";
import { InNavbar } from "@/features/navigation/components/NavbarSlot";
import { useSubjectStorageKey } from "@/features/master-subject/components/subject-scope-provider";
import { DEFAULT_SESSION_NAME } from "../lib/session-name";
import type { PlaceOption, SessionPlace } from "../lib/session-place";
import {
  createSessionAction,
  duplicateSessionAction,
  openSessionAction,
  openToolSessionsAction,
  removeSessionAction,
  renameSessionAction,
  setSessionPlaceAction,
} from "../actions/sessions";
import {
  deviceStorage,
  onLateSave,
  ServerSessionStorage,
  sessionWritesSettled,
  type KeyValueStorage,
  type SaveState,
} from "../lib/session-storage";

export interface SessionMeta {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  /** The skill and subskill this session is for. Absent or null means General. */
  place?: SessionPlace | null;
}

export interface SessionsContextValue {
  toolId: string;
  label: string;
  sessions: SessionMeta[];
  activeId: string;
  active: SessionMeta;
  saveState: SaveState;
  saveError: string | null;
  /** True when the session list is the page's main view (see `picker`). */
  picker: boolean;
  /** Picker mode only: go back to the session list. */
  showSessionList: () => void;
  /** True when the server was unreachable and data is kept on this device only. */
  offline: boolean;
  busy: boolean;
  /** The skills and subskills this person can tag a session with. */
  places: PlaceOption[];
  /** Tags a session with a skill and subskill, or with none (General). */
  setPlace: (id: string, place: SessionPlace | null) => void;
  create: (name?: string, place?: SessionPlace | null) => void;
  duplicate: (id: string) => void;
  rename: (id: string, name: string) => void;
  remove: (id: string) => void;
  switchTo: (id: string) => void;
}

const SessionsContext = createContext<SessionsContextValue | null>(null);
const StorageContext = createContext<KeyValueStorage | null>(null);

/** Full session API, or null when the page is not inside `ToolSessions`. */
export function useSessions(): SessionsContextValue | null {
  return useContext(SessionsContext);
}

/**
 * This device's localStorage, with a separate key per master subject on learning pages.
 * Outside them the keys are unchanged.
 */
function useSubjectDeviceStorage(): KeyValueStorage {
  const subjectKey = useSubjectStorageKey();
  return useMemo(
    () => ({
      getItem: (key: string) => deviceStorage.getItem(subjectKey(key)),
      setItem: (key: string, value: string) => deviceStorage.setItem(subjectKey(key), value),
      removeItem: (key: string) => deviceStorage.removeItem(subjectKey(key)),
    }),
    [subjectKey]
  );
}

/**
 * Storage for persistence hooks. Inside `ToolSessions` it is the active server
 * session; elsewhere it is this device's localStorage.
 */
export function useSessionScope() {
  const server = useContext(StorageContext);
  const device = useSubjectDeviceStorage();
  const storage = server ?? device;
  const scope = useCallback((key: string) => key, []);
  return { storage, scope };
}

interface ToolSessionsProps {
  /** Stable id, e.g. "practice.debate". One independent session list per id. */
  toolId: string;
  /** Human label used in UI copy, e.g. "debate". */
  label?: string;
  /**
   * Page-level picker. The page opens on the session list as its main content,
   * and the children (the tool form) show only after a session is chosen. The
   * session selector is not shown in the navbar in this mode.
   */
  picker?: boolean;
  /** Picker mode: the app's name, shown as the page heading above the session list. */
  title?: string;
  /** Picker mode: one line saying what the tool is for, shown above the session list. */
  description?: string | null;
  /**
   * Session to open first, e.g. from the Sessions hub (?session=). When set, a picker page opens
   * on that session instead of the session list. An unknown id falls back to the newest session.
   */
  initialSessionId?: string;
  /** Picker mode: with only one session there is nothing to pick, so open it. "All sessions" still shows the list. */
  openOnlySession?: boolean;
  /** Skills and subskills a session can be tagged with. Empty for tools that are not per skill. */
  places?: PlaceOption[];
  children: ReactNode;
}

/** Persistence hooks debounce their writes by 300ms. Wait that out before leaving a session. */
const HOOK_SETTLE_MS = 350;

const activeKey = (toolId: string) => `sessions.active.v2:${toolId}`;

/**
 * Generations that are still running, per tool. A session that is still
 * writing must not be switched away from: its result would be lost. Pages call
 * trackSessionWork around their generation; it works even if the page unmounts.
 */
const runningWork = new Map<string, number>();

/** Marks one generation as running for `toolId`. Call the returned function when it ends. */
export function trackSessionWork(toolId: string): () => void {
  runningWork.set(toolId, (runningWork.get(toolId) ?? 0) + 1);
  let done = false;
  return () => {
    if (done) return;
    done = true;
    const count = (runningWork.get(toolId) ?? 1) - 1;
    if (count <= 0) runningWork.delete(toolId);
    else runningWork.set(toolId, count);
  };
}

/** True while a generation for `toolId` is still running. */
export function isSessionWorkActive(toolId: string): boolean {
  return (runningWork.get(toolId) ?? 0) > 0;
}

/** How many ToolSessions are on screen per tool. */
const mountedTools = new Map<string, number>();

/** True while a tool that is on screen has a generation running. Leaving it now could lose the answer. */
export function hasMountedSessionWork(): boolean {
  return [...mountedTools].some(([toolId, count]) => count > 0 && isSessionWorkActive(toolId));
}

const WORK_NOTICE = "A step is still running. Wait for it to finish, then switch sessions.";

/** Shows the notice and returns true when a session change must wait for running work. */
function blockedWhileWorking(toolId: string, setNotice: (value: string | null) => void): boolean {
  if (!isSessionWorkActive(toolId)) {
    setNotice(null);
    return false;
  }
  setNotice(WORK_NOTICE);
  return true;
}

function toMeta(id: string): SessionMeta {
  const now = new Date().toISOString();
  return { id, name: DEFAULT_SESSION_NAME, createdAt: now, updatedAt: now };
}

export function ToolSessions({ toolId, label = "session", picker = false, title, description, initialSessionId, openOnlySession = false, places = [], children }: ToolSessionsProps) {
  const [sessions, setSessions] = useState<SessionMeta[]>([]);
  const [activeId, setActiveId] = useState("main");
  const [view, setView] = useState<"list" | "work">(picker && !initialSessionId ? "list" : "work");
  // Read once, on the first load: the deep link opens one session, later changes stay in the page.
  const initialRef = useRef(initialSessionId);
  const [status, setStatus] = useState<"loading" | "ready" | "offline">("loading");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [epoch, setEpoch] = useState(0);
  const [storage, setStorage] = useState<ServerSessionStorage | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  // Drafts and the last opened session are kept per master subject on this device.
  const device = useSubjectDeviceStorage();

  const storageRef = useRef<ServerSessionStorage | null>(null);
  const stampRef = useRef("");
  const activeRef = useRef("main");
  // Something was saved for this tool while the first load was still running.
  const staleRef = useRef(false);

  const buildStorage = useCallback(
    (sessionId: string, data: Record<string, string>, updatedAt: string) => {
      storageRef.current?.dispose();
      stampRef.current = updatedAt;
      activeRef.current = sessionId;
      const next = new ServerSessionStorage({
        toolId,
        sessionId,
        initial: data,
        legacyFallback: sessionId === "main",
        device,
        onState: (state, detail) => {
          setSaveState(state);
          setSaveError(state === "error" ? (detail ?? "Could not save.") : null);
        },
        onSaved: (stamp, name) => {
          stampRef.current = stamp;
          // The first query names the session: show it without a reload.
          setSessions((current) =>
            current.some((item) => item.id === sessionId && item.name !== name)
              ? current.map((item) => (item.id === sessionId ? { ...item, name } : item))
              : current
          );
        },
      });
      storageRef.current = next;
      setStorage(next);
      setActiveId(sessionId);
      device.setItem(activeKey(toolId), sessionId);
    },
    [toolId, device]
  );

  /** Re-reads the active session, only when this page has nothing unsaved. */
  const refresh = useCallback(async () => {
    const current = storageRef.current;
    if (!current || current.hasPending()) return;
    try {
      const fresh = await openSessionAction(toolId, activeRef.current);
      if (!fresh || storageRef.current !== current || current.hasPending()) return;
      setSessions(fresh.sessions);
      if (fresh.updatedAt !== stampRef.current) {
        buildStorage(activeRef.current, fresh.data, fresh.updatedAt);
        setEpoch((value) => value + 1);
      }
    } catch {
      // Offline: keep what is on screen.
    }
  }, [toolId, buildStorage]);

  const load = useCallback(async () => {
    try {
      // Coming straight back to this tool: let the previous page finish saving first.
      await sessionWritesSettled(toolId);
      const result = await openToolSessionsAction(toolId, initialRef.current ?? device.getItem(activeKey(toolId)) ?? undefined);
      initialRef.current = undefined;
      setSessions(result.sessions);
      buildStorage(result.activeId, result.data, result.updatedAt);
      if (openOnlySession && result.sessions.length === 1) setView("work");
      setStatus("ready");
      if (staleRef.current) {
        staleRef.current = false;
        void refresh();
      }
    } catch (error) {
      console.error(`[ToolSessions] Could not load "${toolId}":`, error);
      setSessions([toMeta("main")]);
      setActiveId("main");
      setStatus("offline");
    }
  }, [toolId, device, buildStorage, refresh, openOnlySession]);

  useEffect(() => {
    mountedTools.set(toolId, (mountedTools.get(toolId) ?? 0) + 1);
    // An answer that finished after its page was left is saved late: show it.
    const unsubscribe = onLateSave(toolId, (sessionId) => {
      if (!storageRef.current) staleRef.current = true;
      else if (sessionId === activeRef.current) void refresh();
    });
    return () => {
      mountedTools.set(toolId, (mountedTools.get(toolId) ?? 1) - 1);
      unsubscribe();
    };
  }, [toolId, refresh]);

  useEffect(() => {
    // Initial load from the server after mount (client-only).
    void load();
    return () => storageRef.current?.dispose();
  }, [load]);

  // Save anything still queued when the tab is hidden or closed.
  useEffect(() => {
    const flush = () => void storageRef.current?.flush();
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flush();
      // Back in view: pick up edits made on another device.
      else void refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", flush);
    };
  }, [refresh]);

  const run = useCallback(async (task: () => Promise<void>) => {
    setBusy(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, HOOK_SETTLE_MS));
      await storageRef.current?.flush();
      await task();
    } catch (error) {
      console.error("[ToolSessions] Session change failed:", error);
      setNotice("That did not work. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }, []);

  const switchTo = useCallback(
    (id: string) => {
      // Already the active session: just show it. The form is not reloaded.
      if (id === activeRef.current) {
        setView("work");
        return;
      }
      if (blockedWhileWorking(toolId, setNotice)) return;
      void run(async () => {
        const result = await openSessionAction(toolId, id);
        if (!result) {
          await load();
          return;
        }
        setSessions(result.sessions);
        buildStorage(id, result.data, result.updatedAt);
        setEpoch((value) => value + 1);
        setView("work");
      });
    },
    [toolId, run, load, buildStorage]
  );

  const create = useCallback(
    (name?: string, place?: SessionPlace | null) => {
      if (blockedWhileWorking(toolId, setNotice)) return;
      void run(async () => {
        const created = await createSessionAction(toolId, name?.trim() ?? "", place ?? null);
        if (!created.ok) {
          setNotice(created.error);
          return;
        }
        const meta = created.data;
        setSessions((current) => [meta, ...current]);
        buildStorage(meta.id, {}, meta.updatedAt);
        setEpoch((value) => value + 1);
        setView("work");
      });
    },
    [toolId, run, buildStorage]
  );

  const duplicate = useCallback(
    (id: string) => {
      if (blockedWhileWorking(toolId, setNotice)) return;
      void run(async () => {
        const result = await duplicateSessionAction(toolId, id);
        if (!result.ok) {
          setNotice(result.error);
          return;
        }
        const copy = result.data;
        setSessions((current) => [copy.meta, ...current]);
        buildStorage(copy.meta.id, copy.data, copy.meta.updatedAt);
        setEpoch((value) => value + 1);
        setView("work");
      });
    },
    [toolId, run, buildStorage]
  );

  const showSessionList = useCallback(() => {
    if (blockedWhileWorking(toolId, setNotice)) return;
    // Through `run`, so the last keystrokes reach storage before the page unmounts.
    void run(async () => setView("list"));
  }, [toolId, run]);

  const setPlace = useCallback(
    (id: string, place: SessionPlace | null) => {
      if (blockedWhileWorking(toolId, setNotice)) return;
      void run(async () => {
        const result = await setSessionPlaceAction(toolId, id, place);
        if (!result.ok) {
          setNotice(result.error);
          return;
        }
        // The saved place is what the server holds, so the page shows that.
        setSessions((current) => current.map((item) => (item.id === id ? { ...item, place: result.data.place ?? null } : item)));
      });
    },
    [toolId, run]
  );

  const rename = useCallback(
    (id: string, name: string) => {
      const clean = name.trim();
      if (!clean) return;
      setSessions((current) => current.map((item) => (item.id === id ? { ...item, name: clean } : item)));
      void run(() => renameSessionAction(toolId, id, clean));
    },
    [toolId, run]
  );

  const remove = useCallback(
    (id: string) => {
      if (blockedWhileWorking(toolId, setNotice)) return;
      void run(async () => {
        const rest = await removeSessionAction(toolId, id);
        setSessions(rest);
        if (id === activeRef.current) {
          // Anything still queued belongs to the deleted session.
          storageRef.current?.discard();
          const next = rest[0];
          const opened = await openSessionAction(toolId, next.id);
          buildStorage(next.id, opened?.data ?? {}, opened?.updatedAt ?? next.updatedAt);
          setEpoch((value) => value + 1);
        }
      });
    },
    [toolId, run, buildStorage]
  );

  const active = sessions.find((item) => item.id === activeId) ?? sessions[0] ?? toMeta("main");

  const value = useMemo<SessionsContextValue>(
    () => ({
      toolId,
      label,
      sessions,
      activeId: active.id,
      active,
      saveState,
      saveError,
      picker,
      showSessionList,
      offline: status === "offline",
      busy,
      places,
      setPlace,
      create,
      duplicate,
      rename,
      remove,
      switchTo,
    }),
    [toolId, label, sessions, active, saveState, saveError, picker, showSessionList, status, busy, places, setPlace, create, duplicate, rename, remove, switchTo]
  );

  if (status === "loading") {
    return (
      <div role="status" aria-label="Loading your sessions" className="mx-auto w-full max-w-4xl space-y-3">
        <div className="h-8 w-2/3 rounded-md bg-muted/50 motion-safe:animate-pulse sm:w-1/3" />
        <div className="h-4 w-full max-w-md rounded bg-muted/40 motion-safe:animate-pulse" />
        <div className="h-20 rounded-xl bg-muted/40 motion-safe:animate-pulse" />
        <span className="sr-only">Loading your sessions</span>
      </div>
    );
  }

  const showList = picker && view === "list";

  return (
    <SessionsContext.Provider value={value}>
      <StorageContext.Provider value={status === "offline" ? null : storage}>
        {notice && (
          <p role="alert" className="mx-auto mb-3 w-full max-w-4xl rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-foreground">
            {notice}
          </p>
        )}
        {showList ? (
          <>
            <SessionList
              label={label}
              title={title}
              description={description}
              sessions={sessions}
              activeId={active.id}
              busy={busy}
              offline={status === "offline"}
              onOpen={switchTo}
              onCreate={() => create()}
              onRename={rename}
              onDuplicate={duplicate}
              onRemove={remove}
            />
          </>
        ) : (
          <>
            {picker && (
              // In the navbar, so the app's own title is the first thing under the navbar on the page.
              <InNavbar>
                <div className="flex min-w-0 items-center gap-2">
                  <Button type="button" variant="ghost" className="h-11 gap-2 max-sm:w-11 max-sm:px-0 sm:h-11 lg:h-9" onClick={showSessionList}>
                    <ArrowLeft className="h-4 w-4" aria-hidden />
                    <span className="max-sm:sr-only">All sessions</span>
                  </Button>
                  <span className="hidden min-w-0 max-w-48 truncate text-sm text-muted-foreground sm:block xl:max-2xl:sr-only">
                    Working in <strong className="font-medium text-foreground">{active.name}</strong>
                  </span>
                </div>
              </InNavbar>
            )}
            {/* Remount on session change so each session has isolated state. */}
            <div key={`${active.id}:${epoch}`} className="contents">
              {children}
            </div>
          </>
        )}
      </StorageContext.Provider>
    </SessionsContext.Provider>
  );
}
