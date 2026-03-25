"use client";

import React from "react";
import { Bot, User } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { ToolCallDisplay } from "./ToolCallDisplay";
import { AuthPrompt } from "./AuthPrompt";
import { ReasoningDisplay } from "./ReasoningDisplay";
import { StructuredOutput } from "./StructuredOutput";
import { HumanApproval } from "./HumanApproval";
import type { ChatMessage } from "@/types";

interface MessageBubbleProps {
  message: ChatMessage;
  userImage?: string;
  onApprove?: (messageId: string) => void;
  onReject?: (messageId: string) => void;
}

export function MessageBubble({ message, userImage, onApprove, onReject }: MessageBubbleProps) {
  const isUser = message.role === "user";
  const isAssistant = message.role === "assistant";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""} mb-6 animate-in fade-in slide-in-from-bottom-2 duration-300`}>
      <Avatar className="w-8 h-8 mt-1 flex-shrink-0">
        {isUser ? (
          <>
            <AvatarImage src={userImage} />
            <AvatarFallback className="bg-blue-600 text-white text-xs">
              <User className="w-4 h-4" />
            </AvatarFallback>
          </>
        ) : (
          <AvatarFallback className="bg-gradient-to-br from-emerald-500 to-cyan-500 text-white text-xs">
            <Bot className="w-4 h-4" />
          </AvatarFallback>
        )}
      </Avatar>

      <div className={`flex-1 max-w-[85%] ${isUser ? "items-end" : "items-start"}`}>
        <div className="flex items-center gap-2 mb-1">
          <span className="text-xs font-medium text-gray-400">
            {isUser ? "You" : "AI Agent"}
          </span>
          <span className="text-xs text-gray-600">
            {new Date(message.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        </div>

        <div
          className={`rounded-2xl px-4 py-3 ${
            isUser
              ? "glass-bubble-user text-white rounded-tr-sm"
              : "glass-bubble rounded-tl-sm"
          }`}
        >
          {isAssistant && message.reasoning && (
            <ReasoningDisplay reasoning={message.reasoning} />
          )}

          {isAssistant && message.toolCalls && message.toolCalls.length > 0 && (
            <div className="mb-2">
              {message.toolCalls.map((tc) => (
                <ToolCallDisplay
                  key={tc.id}
                  name={tc.name}
                  args={tc.args}
                  result={tc.result}
                  status={tc.status}
                />
              ))}
            </div>
          )}

          {isUser ? (
            <p className="text-sm leading-relaxed whitespace-pre-wrap" data-user-message={message.content}>{message.content}</p>
          ) : (
            <MarkdownRenderer content={message.content} />
          )}

          {isAssistant && message.structuredOutput && (
            <StructuredOutput data={message.structuredOutput} />
          )}

          {isAssistant && message.requiresAuth && (
            <AuthPrompt
              tool={message.requiresAuth.tool}
              scopes={message.requiresAuth.scopes}
              authUrl={message.requiresAuth.authUrl}
            />
          )}

          {isAssistant && message.humanApprovalRequired && (
            <HumanApproval
              action="Perform requested action"
              details="The AI agent needs your approval to proceed with this action."
              status={message.humanApprovalStatus || "pending"}
              onApprove={() => onApprove?.(message.id)}
              onReject={() => onReject?.(message.id)}
            />
          )}
        </div>
      </div>
    </div>
  );
}
