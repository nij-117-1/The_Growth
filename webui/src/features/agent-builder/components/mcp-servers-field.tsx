// src/features/agent-builder/components/mcp-servers-field.tsx
/**
 * Editor for an agent's MCP servers. Each server is loaded to list its tools,
 * and the user picks which tools the agent may use. The rows are written to a
 * hidden "mcpServers" field so the form submits them with the rest of the agent.
 */
"use client";

import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { ApprovalLevel, PublicMcpServer } from "../lib/agent-store";

interface DiscoveredTool {
  key: string;
  description: string;
}

type ApprovalChoice = ApprovalLevel | "none";

const APPROVAL_CHOICES: { value: ApprovalChoice; label: string }[] = [
  { value: "none", label: "No approval" },
  { value: "user", label: "User approves in chat" },
  { value: "admin", label: "Admin approves" },
  { value: "both", label: "User, then admin" },
];

interface Row {
  id: string;
  name: string;
  url: string;
  token: string;
  hasToken: boolean;
  /** True when the row came from the saved agent and hasn't been edited in a way that changes its tools. */
  fromSaved: boolean;
  tools: DiscoveredTool[] | null;
  selected: string[];
  approvals: Record<string, ApprovalLevel>;
  loading: boolean;
  error: string | null;
}

interface McpServersFieldProps {
  agentId?: string;
  initial: PublicMcpServer[];
  /** Called when the user changes anything, so the form knows it has unsaved edits. */
  onEdit?: () => void;
  /** Told how many servers are listed. */
  onCount?: (count: number) => void;
}

let rowCounter = 0;
function newRowId() {
  rowCounter += 1;
  return `row-${rowCounter}`;
}

function rowFromSaved(server: PublicMcpServer): Row {
  return {
    id: newRowId(),
    name: server.name,
    url: server.url,
    token: "",
    hasToken: server.hasToken,
    fromSaved: true,
    tools: null,
    selected: server.tools,
    approvals: server.approvals,
    loading: false,
    error: null,
  };
}

function emptyRow(): Row {
  return {
    id: newRowId(),
    name: "",
    url: "",
    token: "",
    hasToken: false,
    fromSaved: false,
    tools: null,
    selected: [],
    approvals: {},
    loading: false,
    error: null,
  };
}

export function McpServersField({ agentId, initial, onEdit, onCount }: McpServersFieldProps) {
  const [rows, setRows] = useState<Row[]>(() => initial.map(rowFromSaved));

  useEffect(() => onCount?.(rows.length), [rows.length, onCount]);

  function updateRow(id: string, patch: (row: Row) => Partial<Row>) {
    setRows((current) => current.map((row) => (row.id === id ? { ...row, ...patch(row) } : row)));
  }

  async function loadTools(row: Row) {
    updateRow(row.id, () => ({ loading: true, error: null }));
    try {
      const res = await fetch("/api/agent-builder/mcp-tools", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agentId, name: row.name, url: row.url, token: row.token }),
      });
      const data = await res.json();
      if (!res.ok) {
        updateRow(row.id, () => ({ loading: false, error: data.error ?? "Could not load tools." }));
        return;
      }

      const tools: DiscoveredTool[] = data.tools;
      const keys = tools.map((tool) => tool.key);
      updateRow(row.id, (current) => {
        // First load of a new server selects everything. Otherwise keep the
        // selection, dropping any tools the server no longer has.
        const firstLoad = current.tools === null && !current.fromSaved;
        const selected = firstLoad ? keys : current.selected.filter((key) => keys.includes(key));
        return { loading: false, error: null, tools, selected, fromSaved: true, hasToken: current.hasToken || current.token.length > 0 };
      });
    } catch {
      updateRow(row.id, () => ({ loading: false, error: "Could not reach the setup API." }));
    }
  }

  useEffect(() => {
    // Saved servers load their tools on open so the checkboxes show the saved selection.
    if (!agentId) return;
    rows.forEach((row) => {
      if (row.fromSaved && row.url) void loadTools(row);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleTool(id: string, key: string) {
    onEdit?.();
    updateRow(id, (row) => ({
      selected: row.selected.includes(key) ? row.selected.filter((k) => k !== key) : [...row.selected, key],
    }));
  }

  function setAll(id: string, select: boolean) {
    onEdit?.();
    updateRow(id, (row) => ({ selected: select ? (row.tools ?? []).map((tool) => tool.key) : [] }));
  }

  function setApproval(id: string, key: string, choice: ApprovalChoice) {
    onEdit?.();
    updateRow(id, (row) => {
      const approvals = { ...row.approvals };
      if (choice === "none") delete approvals[key];
      else approvals[key] = choice;
      return { approvals };
    });
  }

  const serialized = JSON.stringify(
    rows.map((row) => ({
      name: row.name.trim(),
      url: row.url.trim(),
      token: row.token.trim(),
      tools: row.selected,
      approvals: Object.fromEntries(Object.entries(row.approvals).filter(([key]) => row.selected.includes(key))),
    })),
  );

  return (
    <div className="space-y-3" onInput={onEdit}>
      <input type="hidden" name="mcpServers" value={serialized} />

      {rows.length === 0 && (
        <p className="text-sm text-muted-foreground">No MCP servers. This agent can only chat.</p>
      )}

      {rows.map((row) => (
        <div key={row.id} className="space-y-3 rounded-lg border p-3">
          <div className="grid gap-3 *:min-w-0 max-md:grid-cols-1 sm:grid-cols-[1fr_2fr_1fr]">
            <div className="space-y-1">
              <Label htmlFor={`${row.id}-name`}>Server name</Label>
              <Input
                className="h-11 text-base md:h-8 md:text-sm"
                id={`${row.id}-name`}
                value={row.name}
                placeholder="calc"
                autoCapitalize="none"
                autoCorrect="off"
                maxLength={40}
                aria-invalid={row.name && !/^[A-Za-z0-9_-]+$/.test(row.name) ? true : undefined}
                onChange={(event) =>
                  updateRow(row.id, () => ({ name: event.target.value, tools: null, selected: [], fromSaved: false, error: null }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`${row.id}-url`}>MCP URL</Label>
              <Input
                className="h-11 text-base md:h-8 md:text-sm"
                id={`${row.id}-url`}
                type="url"
                autoCapitalize="none"
                autoCorrect="off"
                value={row.url}
                placeholder="http://localhost:6755/mcp"
                onChange={(event) =>
                  updateRow(row.id, () => ({ url: event.target.value, tools: null, selected: [], fromSaved: false, error: null }))
                }
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor={`${row.id}-token`}>Bearer token</Label>
              <Input
                className="h-11 text-base md:h-8 md:text-sm"
                id={`${row.id}-token`}
                type="password"
                autoComplete="new-password"
                value={row.token}
                placeholder={row.hasToken ? "Saved. Leave blank to keep it." : "Optional"}
                onChange={(event) => updateRow(row.id, () => ({ token: event.target.value }))}
              />
            </div>
          </div>

          {row.name && !/^[A-Za-z0-9_-]+$/.test(row.name) && (
            <p className="text-sm text-destructive">The server name may use only letters, digits, _ and -.</p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 md:h-8"
              onClick={() => loadTools(row)}
              disabled={row.loading || !row.name.trim() || !row.url.trim()}
            >
              {row.loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <RefreshCw aria-hidden="true" />}
              {row.tools ? "Reload tools" : "Load tools"}
            </Button>
            {row.tools && row.tools.length > 0 && (
              <>
                <Button type="button" variant="ghost" className="h-11 md:h-8" onClick={() => setAll(row.id, true)}>
                  Select all
                </Button>
                <Button type="button" variant="ghost" className="h-11 md:h-8" onClick={() => setAll(row.id, false)}>
                  Clear
                </Button>
                <span className="text-xs text-muted-foreground max-md:order-last max-md:w-full">
                  {row.selected.length} of {row.tools.length} tools enabled
                </span>
              </>
            )}
            <Button
              type="button"
              variant="ghost"
              className="ml-auto h-11 md:h-8"
              onClick={() => {
                onEdit?.();
                setRows((current) => current.filter((r) => r.id !== row.id));
              }}
            >
              <Trash2 aria-hidden="true" />
              Remove
            </Button>
          </div>

          {row.error && <p role="alert" className="break-words text-sm text-destructive">{row.error}</p>}

          {row.tools && row.tools.length === 0 && (
            <p className="text-sm text-muted-foreground">This server reported no tools.</p>
          )}

          {row.tools && row.tools.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">
                Approval pauses the agent before a tool runs. <span className="font-medium">User</span> asks you in the
                chat. <span className="font-medium">Admin</span> waits for an admin on the Admin Approvals page.
              </p>
              <ul className="space-y-1">
                {row.tools.map((tool) => {
                  const selected = row.selected.includes(tool.key);
                  const level = row.approvals[tool.key];
                  return (
                    <li key={tool.key} className="flex flex-wrap items-center gap-2 rounded-md p-2 hover:bg-muted max-md:border">
                      <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-start gap-2 md:min-h-0">
                        <input
                          type="checkbox"
                          className="mt-1 size-5 accent-primary md:size-4"
                          checked={selected}
                          onChange={() => toggleTool(row.id, tool.key)}
                        />
                        <span className="min-w-0">
                          <span className="block break-all font-mono text-xs">{tool.key}</span>
                          {tool.description && (
                            <span className="block text-xs text-muted-foreground max-md:break-words">{tool.description}</span>
                          )}
                        </span>
                      </label>
                      <Select
                        value={level ?? "none"}
                        onValueChange={(value) => setApproval(row.id, tool.key, value as ApprovalChoice)}
                        disabled={!selected}
                      >
                        <SelectTrigger size="sm" className="h-11 w-full bg-background text-xs max-md:data-[size=sm]:h-11 sm:w-52 md:h-8" aria-label={`Approval for ${tool.key}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {APPROVAL_CHOICES.map((choice) => (
                            <SelectItem key={choice.value} value={choice.value} className="text-xs max-md:min-h-11 max-md:text-sm">
                              {choice.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {!row.tools && !row.loading && !row.error && (
            <p className="text-xs text-muted-foreground">
              Load tools to choose which ones this agent can use.
            </p>
          )}
        </div>
      ))}

      <Button
        type="button"
        variant="outline"
        className="h-11 md:h-8"
        onClick={() => {
          onEdit?.();
          setRows((current) => [...current, emptyRow()]);
        }}
      >
        <Plus aria-hidden="true" />
        Add MCP server
      </Button>
    </div>
  );
}
