"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TwoTapButton } from "../../map/components/TwoTapButton";
import { acceptInvitationAction, leaveInvitationAction } from "../actions";
import type { CoachingItem } from "../lib/service";
import { Messages, PANEL } from "./Messages";
import { useAction } from "./useAction";

export function Coaching({ items }: { items: CoachingItem[] }) {
  const { pending, error, notice, run } = useAction();

  return (
    <section aria-labelledby="coaching" className={`${PANEL} space-y-3`}>
      <h2 id="coaching" className="text-sm font-semibold">
        People you coach
      </h2>
      <Messages error={error} notice={notice} />
      {!items.length && (
        <p className="text-sm text-muted-foreground">No invitations. To be someone’s coach, give them your username.</p>
      )}
      <ul className="space-y-3">
        {items.map((item) => (
          <li key={`${item.learner}-${item.grantId}`} className="space-y-2 rounded-lg border p-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="font-semibold break-words">{item.learner}</p>
              <Badge variant={item.status === "pending" ? "outline" : "secondary"}>{item.status === "pending" ? "Invitation" : "Coaching"}</Badge>
            </div>
            {item.status === "pending" ? (
              <>
                <p className="text-sm text-muted-foreground">
                  Asks you to be their coach. Accept only if you know this person. Never write patient details in comments.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    className="min-h-11"
                    disabled={pending}
                    onClick={() => run(() => acceptInvitationAction(item.learner, item.grantId), "Accepted. You can now open their path.")}
                  >
                    Accept
                  </Button>
                  <TwoTapButton
                    disabled={pending}
                    className="border border-border"
                    confirmLabel={`Yes, decline ${item.learner}`}
                    onConfirm={() => run(() => leaveInvitationAction(item.learner, item.grantId), "Declined.")}
                  >
                    Decline
                  </TwoTapButton>
                </div>
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground break-words">{item.goal}</p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild variant="outline" className="min-h-11">
                    <Link href={{ pathname: "/path/coach/view", query: { learner: item.learner, path: item.pathId } }}>Open path</Link>
                  </Button>
                  <TwoTapButton
                    disabled={pending}
                    className="border border-border"
                    confirmLabel={`Yes, stop coaching ${item.learner}`}
                    onConfirm={() => run(() => leaveInvitationAction(item.learner, item.grantId), "You stopped coaching.")}
                  >
                    Stop coaching
                  </TwoTapButton>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
