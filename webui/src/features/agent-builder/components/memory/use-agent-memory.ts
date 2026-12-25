/** Loads one agent's switches and memory files. Mount with a key per agent. */
"use client";

import { useCallback, useEffect, useState } from "react";
import { loadAgentMemory } from "../../actions/memory-actions";

export type AgentMemory = Awaited<ReturnType<typeof loadAgentMemory>>;

export function useAgentMemory(agentId: string, active = true) {
  const [data, setData] = useState<AgentMemory | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!active) return;
    let current = true;
    void loadAgentMemory(agentId).then(
      (loaded) => {
        if (!current) return;
        setData(loaded);
        setError("");
      },
      (failure: unknown) => current && setError(failure instanceof Error ? failure.message : "Could not load memory."),
    );
    return () => {
      current = false;
    };
  }, [agentId, version, active]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);

  return { data, setData, error, version, reload };
}
