/**
 * Message list for the Roleplay Chat. Learner lines are on the right, the character's replies on
 * the left. Coach feedback is open for the newest reply and folded for older ones.
 */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ChatBubble, ChatLog, TypingBubble } from "@/features/linguistic/components/ChatParts";
import { CoachFeedback } from "@/features/linguistic/components/CoachFeedback";
import type { RoleplayUiMessage } from "../../types";

interface RoleplayTranscriptProps {
  messages: RoleplayUiMessage[];
  isPending: boolean;
}

function ReplyHelp({ reading, translation }: { reading?: string; translation?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="h-11 md:h-8"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {open ? "Hide help" : "Show help"}
      </Button>
      {open && (
        <div className="space-y-1 break-words text-sm text-muted-foreground">
          {reading && <p className="italic">{reading}</p>}
          {translation && <p dir="auto">{translation}</p>}
        </div>
      )}
    </div>
  );
}

export function RoleplayTranscript({ messages, isPending }: RoleplayTranscriptProps) {
  return (
    <ChatLog count={messages.length} pending={isPending}>
      {messages.map((message, index) => {
        const isUser = message.role === "user";
        return (
          <ChatBubble key={index} isUser={isUser}>
            {isUser ? (
              <p dir="auto" className="whitespace-pre-wrap break-words text-base md:text-sm">
                {message.content}
              </p>
            ) : (
              <div className="min-w-0 space-y-3">
                <p className="text-xs font-medium text-muted-foreground">Character (AI-generated)</p>
                <MarkdownContent
                  content={message.content}
                  layout="prose"
                  size="compact"
                  dir="auto"
                  language={message.language}
                  className="text-foreground"
                />
                {(message.reading || message.translation) && (
                  <ReplyHelp reading={message.reading} translation={message.translation} />
                )}
                {message.feedback &&
                  (index === messages.length - 1 ? (
                    <CoachFeedback feedback={message.feedback} />
                  ) : (
                    <details>
                      <summary className="flex min-h-11 cursor-pointer items-center rounded text-xs font-medium text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring md:min-h-8">
                        Coach notes · fluency {message.feedback.fluency_score}/10
                      </summary>
                      <CoachFeedback feedback={message.feedback} />
                    </details>
                  ))}
              </div>
            )}
          </ChatBubble>
        );
      })}
      {isPending && <TypingBubble />}
    </ChatLog>
  );
}
