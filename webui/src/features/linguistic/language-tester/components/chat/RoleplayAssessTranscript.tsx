// src/features/linguistic/language-tester/components/chat/RoleplayAssessTranscript.tsx
/**
 * Message list for the Roleplay Coach. Character bubbles render markdown plus
 * a feedback block with the critique, fluency score and strategies. Built on
 * the shared chat parts (auto-scroll, typing indicator).
 */
"use client";

import { MarkdownContent } from "@/components/ui/markdown-content";
import { Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { ChatBubble, ChatLog, TypingBubble } from "@/features/linguistic/components/ChatParts";
import type { RoleplayAssessUiMessage } from "../../types";

interface RoleplayAssessTranscriptProps {
  messages: RoleplayAssessUiMessage[];
  isPending: boolean;
}

export function RoleplayAssessTranscript({ messages, isPending }: RoleplayAssessTranscriptProps) {
  return (
    <ChatLog count={messages.length} pending={isPending}>
      {messages.map((message, index) => {
        const isUser = message.role === "user";
        return (
          <ChatBubble key={index} isUser={isUser}>
            {isUser ? (
              <p className="whitespace-pre-wrap break-words text-base md:text-sm">{message.content}</p>
            ) : (
              <div className="min-w-0 space-y-3">
                <MarkdownContent content={message.content} enableMath className="max-w-none text-foreground" />
                {message.feedback && (
                      <div className="space-y-2 rounded-lg border border-border bg-card p-3">
                        <p className="flex items-center justify-between gap-2 text-xs font-medium">
                          <span className="flex items-center gap-1.5">
                            <Target className="h-3.5 w-3.5 text-muted-foreground" />
                            Coach Feedback
                          </span>
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5",
                              message.feedback.is_goal_achieved
                                ? "bg-emerald-500/10 text-emerald-600"
                                : "bg-muted text-muted-foreground"
                            )}
                          >
                            Fluency {message.feedback.fluency_score}/10
                            {message.feedback.is_goal_achieved ? " · Goal reached" : ""}
                          </span>
                        </p>
                        {message.feedback.linguistic_critique && (
                          <p className="text-xs leading-relaxed text-muted-foreground">
                            {message.feedback.linguistic_critique}
                          </p>
                        )}
                        {message.feedback.suggested_strategies.length > 0 && (
                          <ul className="space-y-1">
                            {message.feedback.suggested_strategies.map((strategy) => (
                              <li
                                key={strategy}
                                className="text-xs text-muted-foreground"
                              >
                                • {strategy}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    )}
              </div>
            )}
          </ChatBubble>
        );
      })}
      {isPending && <TypingBubble />}
    </ChatLog>
  );
}
