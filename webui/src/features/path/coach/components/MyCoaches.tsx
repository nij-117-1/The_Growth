"use client";

import { Badge } from "@/components/ui/badge";
import { TwoTapButton } from "../../map/components/TwoTapButton";
import { deleteCommentAction, endInvitationAction, removeInvitationAction, setShareScoresAction } from "../actions";
import type { CoachProgress } from "../lib/progress";
import { formatDate } from "../../scores/lib/values";
import { Messages, PANEL } from "./Messages";
import { useAction } from "./useAction";

export interface MyCoach {
  grantId: string;
  coach: string;
  goal: string;
  state: "pending" | "active" | "ended" | "expired";
  shareScores: boolean;
  confirmed: string[];
  comments: { id: string; text: string; day: string }[];
  progress: CoachProgress;
}

const STATE = {
  pending: "Waiting for them to accept",
  active: "Can see this path. They cannot change it.",
  ended: "Ended. They can see nothing.",
  expired: "Not accepted in time. They can see nothing.",
};

const BADGE = {
  pending: { label: "Waiting", variant: "outline" },
  active: { label: "Coaching", variant: "secondary" },
  ended: { label: "Ended", variant: "outline" },
  expired: { label: "Expired", variant: "outline" },
} as const;

/** Idle two-tap buttons look like text by default; a border makes them findable on desktop. */
const SOFT = "border border-border";

export function MyCoaches({ items }: { items: MyCoach[] }) {
  const { pending, error, notice, run } = useAction();

  return (
    <section aria-labelledby="my-coaches" className="space-y-3">
      <h2 id="my-coaches" className="text-lg font-semibold">
        My coaches
      </h2>
      <Messages error={error} notice={notice} />
      {!items.length && (
        <p className={`${PANEL} text-sm text-muted-foreground`}>
          Nobody yet. Invite someone you trust, for example your running coach or a senior colleague. They will see only this path.
        </p>
      )}
      <ul className="space-y-3">
        {items.map((item) => {
          const open = item.state === "pending" || item.state === "active";
          const { progress } = item;
          const percent = progress.total ? Math.round((progress.confirmed / progress.total) * 100) : 0;
          return (
            <li key={item.grantId} className={`${PANEL} space-y-3`}>
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-semibold break-words">{item.coach}</p>
                  <Badge variant={BADGE[item.state].variant}>{BADGE[item.state].label}</Badge>
                  {progress.newComments > 0 && (
                    <Badge variant="outline" className="border-primary text-foreground">
                      {progress.newComments} new {progress.newComments === 1 ? "comment" : "comments"}
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground break-words">{item.goal}</p>
                <p className="text-sm">{STATE[item.state]}</p>
              </div>

              {item.state === "active" && (
                <div className="space-y-1">
                  <div
                    role="img"
                    aria-label={`${item.coach} has confirmed ${progress.confirmed} of ${progress.total} steps`}
                    className="h-2 w-full overflow-hidden rounded-full bg-muted"
                  >
                    <div className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {progress.confirmed} of {progress.total} steps confirmed by {item.coach}
                  </p>
                </div>
              )}

              {open && (
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 accent-primary"
                    checked={item.shareScores}
                    disabled={pending}
                    onChange={(event) => {
                      const share = event.target.checked;
                      run(() => setShareScoresAction(item.grantId, share), share ? "Results are now shared." : "Results are no longer shared.");
                    }}
                  />
                  Share my results with {item.coach}
                </label>
              )}

              {item.confirmed.length > 0 && (
                <details className="text-sm">
                  <summary className="min-h-11 cursor-pointer py-2 font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    Steps {item.coach} confirmed ({item.confirmed.length})
                  </summary>
                  <ul className="list-disc pl-5">
                    {item.confirmed.map((text, index) => (
                      <li key={index} className="break-words">
                        {text}
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              {item.comments.length > 0 && (
                <details open={item.state === "active" && progress.newComments > 0}>
                  <summary className="min-h-11 cursor-pointer py-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    Comments from {item.coach} ({item.comments.length})
                    {progress.lastComment && (
                      <span className="ml-2 text-xs font-normal text-muted-foreground">Latest {formatDate(progress.lastComment.slice(0, 10))}</span>
                    )}
                  </summary>
                  <ul className="space-y-2">
                    {item.comments.toReversed().map((comment) => (
                      <li key={comment.id} className="rounded-lg border p-3 text-sm">
                        <p className="whitespace-pre-wrap break-words">{comment.text}</p>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-muted-foreground">{comment.day}</span>
                          <TwoTapButton
                            disabled={pending}
                            className={SOFT}
                            confirmLabel={`Delete comment of ${comment.day}?`}
                            aria-label={`Delete comment of ${comment.day}: ${comment.text.slice(0, 40)}`}
                            onConfirm={() => run(() => deleteCommentAction(item.grantId, comment.id), "Comment deleted.")}
                          >
                            Delete
                          </TwoTapButton>
                        </div>
                      </li>
                    ))}
                  </ul>
                </details>
              )}

              {open ? (
                <TwoTapButton
                  disabled={pending}
                  className={SOFT}
                  confirmLabel={`Yes, end coaching with ${item.coach}`}
                  onConfirm={() => run(() => endInvitationAction(item.grantId), `${item.coach} can no longer see your path.`)}
                >
                  {item.state === "pending" ? "Cancel invitation" : "End coaching"}
                </TwoTapButton>
              ) : (
                <TwoTapButton
                  disabled={pending}
                  className={SOFT}
                  confirmLabel={`Remove ${item.coach} and their ${item.comments.length} comments?`}
                  onConfirm={() => run(() => removeInvitationAction(item.grantId), "Removed.")}
                >
                  Remove from list
                </TwoTapButton>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
