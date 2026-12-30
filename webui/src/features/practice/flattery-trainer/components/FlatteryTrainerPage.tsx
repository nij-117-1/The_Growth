// src/features/practice/flattery-trainer/components/FlatteryTrainerPage.tsx
/**
 * Flattery Trainer: a short live conversation in which the user works in a compliment, then gets
 * coaching and can retry the same moment to compare.
 */
"use client";

import { useEffect, useRef } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { ErrorState, LoadingState } from "@/features/common/components/states";
import { usePersistedState } from "@/features/learning/explainer/hooks/usePersistedState";
import { useToolRequest } from "@/features/learning/explainer/hooks/useToolRequest";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import { unwrapAction } from "@/lib/action-result";
import { cn } from "@/lib/utils";
import { replyAction, reportAction, startScenarioAction } from "../actions";
import { MAX_MESSAGE, MAX_TURNS, type Message, type Reply, type ReplyRequest, type Report, type ReportRequest, type Scenario, type Setup } from "../lib/schemas";
import { FEELING_LABELS } from "../lib/score";
import { suggestedLine } from "../lib/retry";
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

// Adopted design (design-lab, 2026-12-30). Differs on purpose: on phones the praise hooks sit above the chat and the coaching follows the last line (one column, no side panel); coaching starts a retry with its stronger line already in the box; the flow is stated on setup; loading and errors use the shared blocks, with retry, and keep the line typed.
export function FlatteryTrainerPage() {
  const session = usePersistedState<Session | null>({ key: SESSION_KEY, initialValue: null });
  const current = session.value;
  const reportRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLTextAreaElement>(null);
  /** Where focus should go after the next render: the coaching that just arrived, or the box for a retry with a line. */
  const focusNext = useRef<"report" | "line" | null>(null);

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
    onSuccess: (report, input) => {
      focusNext.current = "report";
      update(input.attemptId, (value) => ({ ...value, report }));
    },
  });

  const reportId = current?.report ? current.attemptId : null;
  const lineFocusId = current?.attemptId ?? null;
  // Move focus once the new screen is on it. Only for a change made here, never on a page reload.
  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === "report") reportRef.current?.focus();
    if (target === "line") lineRef.current?.focus();
  }, [reportId, lineFocusId]);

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
  const finish = () => coach.execute({ attemptId, scenario, history: messages });
  const clearRequests = () => {
    reply.cancel();
    reply.reset();
    coach.cancel();
    coach.reset();
  };
  /** A fresh conversation on the same moment. A line, when given, starts in the box to edit or send. */
  const retry = (startLine = "") => {
    clearRequests();
    if (startLine) focusNext.current = "line";
    session.setValue({ attemptId: crypto.randomUUID(), scenario, messages: [], draft: startLine, report: null, previous: report ?? previous });
  };
  const leave = () => {
    clearRequests();
    start.reset();
    session.setValue(null);
  };

  return (
    <div className="mx-auto w-full max-w-7xl space-y-4">
      {header}
      <div className="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <aside
          className={cn("min-w-0 space-y-4 lg:col-start-2 lg:row-start-1 lg:order-none", report ? "order-last" : "order-first")}
        >
          {report ? (
            <div ref={reportRef} tabIndex={-1} className="outline-none">
              <ReportCard
                report={report}
                previous={previous}
                messages={messages}
                name={scenario.person_name}
                onTryLine={() => retry(suggestedLine(report))}
                onRetry={() => retry()}
              />
            </div>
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

        <Card className="min-w-0 lg:col-start-1 lg:row-start-1">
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
              <LoadingState label={coach.isPending ? "Your coach is reading the conversation…" : `${scenario.person_name} is replying…`} />
            )}
            {reply.error && <ErrorState message={`${reply.error} Your line is still in the box.`} onRetry={send} />}
            {coach.error && <ErrorState message={`${coach.error} Your conversation is kept.`} onRetry={finish} />}
            {open && (
              <form
                className="flex items-end gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  send();
                }}
              >
                <Textarea
                  ref={lineRef}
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
                  onClick={finish}
                >
                  Finish and get coaching
                </Button>
              )}
              <TwoTapButton label="New moment" armedLabel="Tap again to discard this one" onConfirm={leave} />
              {!report &&
                (turns === 0 ? (
                  <span className="text-xs text-muted-foreground">Send a line first, then finish for coaching.</span>
                ) : (
                  <span className="text-xs text-muted-foreground">{MAX_TURNS - turns} lines left</span>
                ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
