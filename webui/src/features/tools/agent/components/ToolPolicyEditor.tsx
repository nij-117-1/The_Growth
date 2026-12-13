"use client";

// src/features/tools/agent/components/ToolPolicyEditor.tsx
/** Sets how each tool is gated: run freely, ask first, let the user edit, or never run. */
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TOOL_MODE_HELP, TOOL_MODES } from "../lib/agent-model";
import type { ToolListing, ToolMode } from "../types";

interface Props {
  listings: ToolListing[];
  policy: Record<string, ToolMode>;
  defaultMode: ToolMode;
  onChange: (policy: Record<string, ToolMode>, defaultMode: ToolMode) => void;
}

export function ToolPolicyEditor({ listings, policy, defaultMode, onChange }: Props) {
  const modeFor = (key: string) => policy[key] ?? defaultMode;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor="agent-default-mode">Default for new tools</Label>
        <Select value={defaultMode} onValueChange={(value) => onChange(policy, value as ToolMode)}>
          <SelectTrigger id="agent-default-mode" className="w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {TOOL_MODES.map((mode) => (
              <SelectItem key={mode} value={mode}>
                {TOOL_MODE_HELP[mode]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {listings.length === 0 && <p className="text-sm text-muted-foreground">No tools found. Add a server and load its tools.</p>}
      <ul className="space-y-2">
        {listings.map((tool) => (
          <li key={tool.key} className="flex flex-wrap items-center justify-between gap-2 rounded-md border p-2">
            <div className="min-w-0">
              <p className="truncate font-mono text-sm">{tool.key}</p>
              <p className="truncate text-xs text-muted-foreground">
                <Badge variant="outline" className="mr-1">
                  {tool.serverName}
                </Badge>
                {tool.description}
              </p>
            </div>
            <Select
              value={modeFor(tool.key)}
              onValueChange={(value) => onChange({ ...policy, [tool.key]: value as ToolMode }, defaultMode)}
            >
              <SelectTrigger className="w-56" aria-label={`Mode for ${tool.key}`}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TOOL_MODES.map((mode) => (
                  <SelectItem key={mode} value={mode}>
                    {TOOL_MODE_HELP[mode]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </li>
        ))}
      </ul>
    </div>
  );
}
