// src/features/practice/flattery-trainer/components/FlatteryTrainerPage.tsx
/**
 * Flattery Trainer: a short live conversation in which the user works in a compliment, then gets
 * coaching and can retry the same moment to compare.
 */
"use client";

import { Loader2, RotateCcw, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import { unwrapAction } from "@/lib/action-result";
import { replyAction, reportAction, startScenarioAction } from "../actions";
import { MAX_MESSAGE, MAX_TURNS, type Message, type Reply, type ReplyRequest, type Report, type ReportRequest, type Scenario, type Setup } from "../lib/schemas";
import { FEELING_LABELS } from "../lib/score";
import { ReportCard } from "./ReportCard";
import { SetupCard } from "./SetupCard";

const SESSION_KEY = "practice.flattery-trainer.session.v1";

interface Session {
  /** Changes on every retry, so a late reply never lands in a newer conversation. */
  attemptId: string;
  scenario: Scenario;
  messages: Message[];
  draft: string;
  report: Report | null;
  /** The report of the attempt before this one, for comparison. */
  previous: Report | null;
}

const runStart = async (setup: Setup) => unwrapAction(await startScenarioAction(setup));
type Turn = ReplyRequest & { attemptId: string };
// The action's schema drops attemptId; it is only used here to match the answer to its conversation.
const runReply = async (turn: Turn): Promise<Reply> => unwrapAction(await replyAction(turn));
type Finish = ReportRequest & { attemptId: string };
const runReport = async (finish: Finish): Promise<Report> => unwrapAction(await reportAction(finish));

function Line({ name, message }: { name: string; message: Pick<Message, "role" | "text" | "feeling"> }) {
  const mine = message.role === "you";
  return (
    <li className={mine ? "flex flex-col items-end" : "flex flex-col items-start"}>
      <span className="sr-only">{mine ? "You" : name}: </span>
      <p className={`max-w-[85%] rounded-lg px-3 py-2 break-words whitespace-pre-wrap ${mine ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
        {message.text}
      </p>
      {message.feeling && <span className="mt-1 text-xs text-muted-foreground">{FEELING_LABELS[message.feeling]}</span>}
    </li>
  );
}

export function FlatteryTrainerPage() {
  const session = usePersistedState<Session | null>({ key: SESSION_KEY, initialValue: null });
  const current = session.value;

  /** Applies a change only if the conversation it was made for is still on screen. */
  const update = (attemptId: string, change: (value: Session) => Session) =>
    session.setValue((value) => (value && value.attemptId === attemptId ? change(value) : value));

  const start = useToolRequest<Setup, Scenario>({
    run: runStart,
    onSuccess: (scenario) =>
      session.setValue({ attemptId: crypto.randomUUID(), scenario, messages: [], draft: "", report: null, previous: null }),
  });
  const reply = useToolRequest<Turn, Reply>({
    run: runReply,
    onSuccess: (data, input) =>
      update(input.attemptId, (value) => ({
        ...value,
        draft: value.draft.trim() === input.message ? "" : value.draft,
        messages: [
          ...value.messages,
          { role: "you", text: input.message },
          { role: "them", text: data.reply, feeling: data.feeling, thought: data.private_thought },
        ],
      })),
  });
  const coach = useToolRequest<Finish, Report>({
    run: runReport,
    onSuccess: (report, input) => update(input.attemptId, (value) => ({ ...value, report })),
  });

  const header = (
    <header className="space-y-1">
      <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Flattery Trainer</h1>
      <p className="max-w-2xl text-sm text-muted-foreground">
        Give praise that is believed: name something real, keep it in proportion, and ask for nothing.
      </p>
    </header>
  );

  if (!session.hydrated) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        {header}
        <p role="status" className="text-sm text-muted-foreground">
          Loading your saved conversation…
        </p>
      </div>
    );
  }

  if (!current) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-4">
        {header}
        <SetupCard onStart={start.execute} pending={start.isPending} error={start.error} />
        {start.isPending && (
          <p role="status" className="sr-only">
            Setting the scene…
          </p>
        )}
      </div>
    );
  }

  const { scenario, messages, draft, report, previous, attemptId } = current;
  const turns = messages.filter((message) => message.role === "you").length;
  const busy = reply.isPending || coach.isPending;
  const open = !report && turns < MAX_TURNS;
  const line = draft.trim();

  const send = () => {
    if (!line || busy || !open) return;
    reply.execute({ attemptId, scenario, history: messages, message: line });
  };
  const clearRequests = () => {
    reply.cancel();
    reply.reset();
    coach.cancel();
    coach.reset();
  };
  const retry = () => {
    clearRequests();
    session.setValue({ attemptId: crypto.randomUUID(), scenario, messages: [], draft: "", report: null, previous: report ?? previous });
  };
  const leave = () => {
    clearRequests();
    start.reset();
    session.setValue(null);
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      {header}
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <Card className="min-w-0">
          <CardHeader>
            <CardTitle>{scenario.title}</CardTitle>
            <p className="text-sm text-muted-foreground">{scenario.situation}</p>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-xs text-muted-foreground">
              {scenario.person_name} is played by AI, so their replies are AI-generated. What you type here is sent to your AI model.
            </p>
            <ul className="space-y-3" aria-live="polite">
              <Line name={scenario.person_name} message={{ role: "them", text: scenario.opening_line }} />
              {messages.map((message, index) => (
                <Line key={index} name={scenario.person_name} message={message} />
              ))}
              {reply.isPending && <Line name={scenario.person_name} message={{ role: "you", text: line }} />}
            </ul>
            {busy && (
              <p role="status" className="flex items-center gap-2 text-muted-foreground">
                <Loader2 className="size-4 animate-spin motion-reduce:animate-none" />
                {coach.isPending ? "Your coach is reading the conversation…" : `${scenario.person_name} is replying…`}
              </p>
            )}
            {(reply.error || coach.error) && (
              <p role="alert" className="text-destructive">
                {reply.error ?? coach.error}
              </p>
            )}
            {open && (
              <form
                className="flex items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  send();
                }}
              >
                <Textarea
                  aria-label="Your line"
                  value={draft}
                  maxLength={MAX_MESSAGE}
                  readOnly={busy}
                  placeholder="Say it the way you would out loud"
                  onChange={(event) => update(attemptId, (value) => ({ ...value, draft: event.target.value }))}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                      event.preventDefault();
                      send();
                    }
                  }}
                />
                <Button type="submit" size="icon" className="size-11 shrink-0" aria-label="Send" disabled={!line || busy}>
                  <Send className="size-4" />
                </Button>
              </form>
            )}
            <div className="flex flex-wrap items-center gap-2">
              {!report && (
                <Button
                  type="button"
                  variant={open ? "outline" : "default"}
                  className="h-11 lg:h-8"
                  disabled={turns === 0 || busy}
                  onClick={() => coach.execute({ attemptId, scenario, history: messages })}
                >
                  Finish and get coaching
                </Button>
              )}
              {report && (
                <Button type="button" className="h-11 lg:h-8" onClick={retry}>
                  <RotateCcw className="size-4" />
                  Try this moment again
                </Button>
              )}
              <TwoTapButton label="New moment" armedLabel="Tap again to discard this one" onConfirm={leave} />
              {!report && <span className="text-xs text-muted-foreground">{MAX_TURNS - turns} lines left</span>}
            </div>
          </CardContent>
        </Card>

        <aside className="min-w-0 space-y-4">
          {report ? (
            <ReportCard report={report} previous={previous} messages={messages} name={scenario.person_name} />
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>What you noticed</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {scenario.person_name}, {scenario.person_role}
                </p>
              </CardHeader>
              <CardContent className="text-sm">
                <ul className="list-disc space-y-1 pl-5">
                  {scenario.details.map((detail) => (
                    <li key={detail}>{detail}</li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}
        </aside>
      </div>
    </div>
  );
}
