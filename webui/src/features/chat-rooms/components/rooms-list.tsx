"use client";

/** Your chat rooms, newest first. Delete asks twice and names the room. */
// Adopted design (design-lab, 2026-12-30). Differs on purpose: one shared page header with the New room action, and an empty state that offers a first room instead of a dashed note.
import Link from "next/link";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessagesSquare, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/features/common/components/states";
import { PageHeader } from "@/features/common/components/page-header";
import { TwoTapDeleteButton } from "@/features/agent-builder/components/two-tap-delete-button";
import { deleteChatRoom } from "../actions/room-actions";

export interface RoomListItem {
  id: string;
  title: string;
  topic: string;
  mode: string;
  people: { name: string; avatar: string }[];
  updated: string;
}

export function RoomsList({ rooms }: { rooms: RoomListItem[] }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const [deleting, setDeleting] = useState<string | null>(null);

  const remove = (id: string) => {
    setDeleting(id);
    setError("");
    startTransition(async () => {
      const result = await deleteChatRoom(id);
      setDeleting(null);
      if (!result.ok) setError(result.error);
      else router.refresh();
    });
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6">
      <PageHeader
        icon={MessagesSquare}
        title="Chat rooms"
        description="Group talks with several agents and you. Each room keeps its own history."
        actions={
          <Button asChild className="h-11 md:h-9">
            <Link href="/communicate/chat-rooms/new">
              <Plus aria-hidden="true" /> New room
            </Link>
          </Button>
        }
      />

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      {rooms.length === 0 ? (
        <EmptyState
          icon={MessagesSquare}
          title="No rooms yet"
          action={
            <Button asChild>
              <Link href="/communicate/chat-rooms/new">Start your first room</Link>
            </Button>
          }
        >
          <p>
            Start one with a topic, for example &quot;Should we launch in March?&quot;, and pick two or three agents to discuss it. The starter team is one tap away.
          </p>
        </EmptyState>
      ) : (
        <ul className="space-y-2">
          {rooms.map((room) => (
            <li key={room.id} className="flex items-stretch gap-2 rounded-md border bg-card">
              <Link href={`/communicate/chat-rooms/${room.id}`} className="min-w-0 flex-1 rounded-md p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                <p className="truncate font-medium">{room.title}</p>
                {room.topic && <p className="line-clamp-1 text-sm text-muted-foreground">{room.topic}</p>}
                <p className="mt-1 text-xs text-muted-foreground">
                  {room.people.map((p) => `${p.avatar} ${p.name}`).join(" · ")} · {room.mode === "router" ? "Router" : "Random"} · {room.updated}
                </p>
              </Link>
              <div className="flex items-center pr-3">
                <TwoTapDeleteButton
                  label={room.title}
                  compact
                  busy={pending && deleting === room.id}
                  onConfirm={() => remove(room.id)}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
