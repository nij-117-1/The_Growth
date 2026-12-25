/**
 * Message list for the Lesson Tutor. Learner messages are right-aligned bubbles. Tutor messages
 * show the feedback on the learner's last line, the next step, and the phrases it taught.
 */
"use client";

import { useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ChatBubble, ChatLog, TypingBubble } from "@/features/linguistic/components/ChatParts";
import type { LessonTutorUiMessage } from "../../types";
import { PhraseList } from "../phrases/PhraseList";

interface LessonTutorTranscriptProps {
  messages: LessonTutorUiMessage[];
  isPending: boolean;
}

export function LessonTutorTranscript({ messages, isPending }: LessonTutorTranscriptProps) {
  // The tutor explains in the native language; target phrases have their own buttons.
  const { nativeLanguage } = useToolLanguagePair();
  return (
    <ChatLog count={messages.length} pending={isPending}>
      {messages.map((message, index) => {
        const isUser = message.role === "user";
        return (
          <ChatBubble key={index} isUser={isUser}>
            {isUser ? (
              <p dir="auto" className="whitespace-pre-wrap break-words text-base md:text-sm">
                <span className="sr-only">You: </span>
                {message.content}
              </p>
            ) : (
              <div className="min-w-0 space-y-3">
                <p className="text-xs font-medium text-muted-foreground">AI tutor</p>
                {message.feedback && (
                  <div className="rounded-md border border-border bg-card px-3 py-2">
                    <p className="mb-1 text-xs font-medium text-muted-foreground">Feedback on your answer</p>
                    <MarkdownContent
                      content={message.feedback}
                      layout="prose"
                      size="compact"
                      dir="auto"
                      enableMath={false}
                      listen={false}
                      className="text-foreground"
                    />
                  </div>
                )}
                <MarkdownContent
                  content={message.content}
                  layout="prose"
                  size="compact"
                  dir="auto"
                  enableMath={false}
                  language={nativeLanguage}
                  className="text-foreground"
                />
                {message.phrases && message.phrases.length > 0 && (
                  <div className="border-t border-border pt-2">
                    <PhraseList
                      phrases={message.phrases.map((phrase) => ({ ...phrase, targetLanguage: message.targetLanguage }))}
                    />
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
