/** Search box, On/Off/All toggle and a count, above a long list of agents. Presentational only. */
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ON_FILTERS, type OnFilter } from "../lib/agent-filter";

interface AgentListToolbarProps {
  /** Names the search box for screen readers, e.g. "Search agents in this skill". */
  searchLabel: string;
  query: string;
  onQueryChange: (query: string) => void;
  filter: OnFilter;
  onFilterChange: (filter: OnFilter) => void;
  shown: number;
  total: number;
}

export function AgentListToolbar({ searchLabel, query, onQueryChange, filter, onFilterChange, shown, total }: AgentListToolbarProps) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
      <div className="relative min-w-0 flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        <Input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder="Search by name or job"
          aria-label={searchLabel}
          className="h-11 pl-9 md:h-8"
        />
      </div>
      <div role="group" aria-label="Show agents" className="flex shrink-0 gap-1 rounded-lg bg-muted p-1">
        {ON_FILTERS.map((option) => (
          <Button
            key={option.value}
            type="button"
            variant={filter === option.value ? "default" : "ghost"}
            aria-pressed={filter === option.value}
            onClick={() => onFilterChange(option.value)}
            className="h-9 min-w-14 flex-1 md:h-7"
          >
            {option.label}
          </Button>
        ))}
      </div>
      <p className="text-sm whitespace-nowrap text-muted-foreground sm:w-28 sm:text-right" aria-live="polite">
        Showing {shown} of {total}
      </p>
    </div>
  );
}
