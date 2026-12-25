/** Marks a talk-only agent (no tools) in the chat picker, the header, and the empty chat. */
import { Badge } from "@/components/ui/badge";

export function PersonaBadge() {
  return (
    <Badge variant="secondary" className="shrink-0" title="Talk only: this agent has no tools">
      Persona
    </Badge>
  );
}
