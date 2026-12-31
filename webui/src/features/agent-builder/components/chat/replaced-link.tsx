/** Sends the reader from a merged agent's old chat to the agent that replaced it. */
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function ReplacedLink({ agent }: { agent: { id: string; name: string } }) {
  return (
    <Button asChild className="h-11 md:h-9">
      <Link href={`/chat/agents?agent=${encodeURIComponent(agent.id)}`}>Continue with {agent.name}</Link>
    </Button>
  );
}
