"use client";

import { TwoTapButton } from "../../map/components/TwoTapButton";
import { deleteCommentAction, endInvitationAction, removeInvitationAction, setShareScoresAction } from "../actions";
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
}

const STATE = {
  pending: "Waiting for them to accept",
  active: "Coaching you",
  ended: "Ended. They can see nothing.",
  expired: "Not accepted in time. They can see nothing.",
};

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
          Nobody yet. Invite someone you trust, for example your running coach or a senior colleague.
        </p>
      )}
      <ul className="space-y-3">
        {items.map((item) => {
          const open = item.state === "pending" || item.state === "active";
          return (
            <li key={item.grantId} className={`${PANEL} space-y-3`}>
              <div className="min-w-0">
                <p className="font-semibold break-words">{item.coach}</p>
                <p className="text-sm text-muted-foreground break-words">{item.goal}</p>
                <p className="text-sm">{STATE[item.state]}</p>
              </div>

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
                <div className="text-sm">
                  <p className="font-medium">Coach confirmed</p>
                  <ul className="list-disc pl-5">
                    {item.confirmed.map((text, index) => (
                      <li key={index} className="break-words">
                        {text}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {item.comments.length > 0 && (
                <details open={item.state === "active"}>
                  <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring">
                    Comments from {item.coach} ({item.comments.length})
                  </summary>
                  <ul className="space-y-2">
                    {item.comments.toReversed().map((comment) => (
                      <li key={comment.id} className="rounded-lg border p-3 text-sm">
                        <p className="whitespace-pre-wrap break-words">{comment.text}</p>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs text-muted-foreground">{comment.day}</span>
                          <TwoTapButton
                            disabled={pending}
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
                  confirmLabel={`Yes, end coaching with ${item.coach}`}
                  onConfirm={() => run(() => endInvitationAction(item.grantId), `${item.coach} can no longer see your path.`)}
                >
                  {item.state === "pending" ? "Cancel invitation" : "End coaching"}
                </TwoTapButton>
              ) : (
                <TwoTapButton
                  disabled={pending}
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
