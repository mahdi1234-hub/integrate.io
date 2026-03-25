"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useSession, signIn, signOut } from "next-auth/react";
import {
  Send,
  Loader2,
  Bot,
  Sparkles,
  LogOut,
  LogIn,
  Mail,
  CheckSquare,
  Calendar,
  HardDrive,
  Users,
  Trash2,
  GitBranch,
  MessageSquare,
  Brain,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageBubble } from "./MessageBubble";
import type { ChatMessage, ChatBranch } from "@/types";

const QUICK_ACTIONS = [
  { label: "Latest emails", icon: Mail, prompt: "Show me my latest emails" },
  { label: "My tasks", icon: CheckSquare, prompt: "List all my tasks" },
  { label: "Upcoming events", icon: Calendar, prompt: "What are my upcoming calendar events?" },
  { label: "My files", icon: HardDrive, prompt: "Show my recent Google Drive files" },
  { label: "My contacts", icon: Users, prompt: "List my contacts" },
];

export function ChatInterface() {
  const { data: session, status } = useSession();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [branches, setBranches] = useState<ChatBranch[]>([]);
  const [activeBranchId, setActiveBranchId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const [thinkingState, setThinkingState] = useState<string | null>(null);
  const [showBranches, setShowBranches] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, streamingContent, scrollToBottom]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  // After OAuth redirect: auto-resend the pending message
  useEffect(() => {
    if (status !== "authenticated") return;

    const params = new URLSearchParams(window.location.search);
    const authSuccess = params.get("authSuccess");
    if (!authSuccess) return;

    // Clean up URL
    window.history.replaceState({}, "", "/");

    const pendingMessage = localStorage.getItem("pendingMessage");
    const pendingTool = localStorage.getItem("pendingTool");
    localStorage.removeItem("pendingMessage");
    localStorage.removeItem("pendingTool");

    if (pendingMessage) {
      // Small delay to let session update with new scopes
      setTimeout(() => {
        sendMessage(pendingMessage);
      }, 1000);
    } else if (pendingTool) {
      const toolMessages: Record<string, string> = {
        gmail: "Show me my latest emails",
        tasks: "List all my tasks",
        calendar: "What are my upcoming calendar events?",
        drive: "Show my recent Google Drive files",
        contacts: "List my contacts",
      };
      setTimeout(() => {
        sendMessage(toolMessages[pendingTool] || `Access my ${pendingTool} data`);
      }, 1000);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  // Flashlight effect for cards
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      const cards = document.querySelectorAll(".card-flashlight");
      cards.forEach((card) => {
        const rect = (card as HTMLElement).getBoundingClientRect();
        (card as HTMLElement).style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
        (card as HTMLElement).style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
      });
    };
    document.addEventListener("mousemove", handleMouseMove);
    return () => document.removeEventListener("mousemove", handleMouseMove);
  }, []);

  const activeMessages = activeBranchId
    ? branches.find((b) => b.id === activeBranchId)?.messages || []
    : messages;

  const sendMessage = async (content: string) => {
    if (!content.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: "user",
      content: content.trim(),
      timestamp: new Date(),
    };

    const updatedMessages = [...activeMessages, userMessage];
    if (activeBranchId) {
      setBranches((prev) =>
        prev.map((b) =>
          b.id === activeBranchId ? { ...b, messages: updatedMessages } : b
        )
      );
    } else {
      setMessages(updatedMessages);
    }

    setInput("");
    setIsLoading(true);
    setStreamingContent("");
    setThinkingState("Analyzing your request...");

    try {
      const historyForApi = updatedMessages
        .filter((m) => m.role === "user" || m.role === "assistant")
        .map((m) => ({ role: m.role, content: m.content }));

      // Streaming request
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: historyForApi, stream: true }),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || "Failed to get response");
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      let fullContent = "";
      let toolCalls: ChatMessage["toolCalls"] = [];
      let requiresAuth: ChatMessage["requiresAuth"] = undefined;
      let reasoning: string | undefined = undefined;

      if (reader) {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          const chunk = decoder.decode(value, { stream: true });
          const lines = chunk.split("\n").filter((l) => l.startsWith("data: "));

          for (const line of lines) {
            const jsonStr = line.slice(6);
            if (jsonStr === "[DONE]") continue;

            try {
              const event = JSON.parse(jsonStr);

              if (event.type === "thinking") {
                setThinkingState(event.content);
              } else if (event.type === "tool_start") {
                setThinkingState(`Using tool: ${event.name}...`);
              } else if (event.type === "tool_end") {
                if (!toolCalls) toolCalls = [];
                toolCalls.push({
                  id: event.id || `tc_${Date.now()}`,
                  name: event.name,
                  args: event.args || {},
                  status: event.status || "completed",
                  result: event.result,
                });
                setThinkingState(null);
              } else if (event.type === "token") {
                fullContent += event.content;
                setStreamingContent(fullContent);
                setThinkingState(null);
              } else if (event.type === "reasoning") {
                reasoning = event.content;
              } else if (event.type === "auth_required") {
                requiresAuth = event.data;
                fullContent = event.content || fullContent;
              } else if (event.type === "complete") {
                fullContent = event.content || fullContent;
                toolCalls = event.toolCalls || toolCalls;
                requiresAuth = event.requiresAuth || requiresAuth;
                reasoning = event.reasoning || reasoning;
              }
            } catch {
              // Skip malformed JSON
            }
          }
        }
      }

      setStreamingContent("");
      setThinkingState(null);

      const assistantMessage: ChatMessage = {
        id: `msg_${Date.now()}_assistant`,
        role: "assistant",
        content: fullContent,
        timestamp: new Date(),
        toolCalls: toolCalls && toolCalls.length > 0 ? toolCalls : undefined,
        requiresAuth,
        reasoning,
      };

      const newMessages = [...updatedMessages, assistantMessage];
      if (activeBranchId) {
        setBranches((prev) =>
          prev.map((b) =>
            b.id === activeBranchId ? { ...b, messages: newMessages } : b
          )
        );
      } else {
        setMessages(newMessages);
      }
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : "Something went wrong";
      const errorMessage: ChatMessage = {
        id: `msg_${Date.now()}_error`,
        role: "assistant",
        content: `Sorry, I encountered an error: ${errMsg}. Please try again.`,
        timestamp: new Date(),
      };

      const newMessages = [...updatedMessages, errorMessage];
      if (activeBranchId) {
        setBranches((prev) =>
          prev.map((b) =>
            b.id === activeBranchId ? { ...b, messages: newMessages } : b
          )
        );
      } else {
        setMessages(newMessages);
      }
    } finally {
      setIsLoading(false);
      setStreamingContent("");
      setThinkingState(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  const handleApprove = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, humanApprovalStatus: "approved" as const } : m
      )
    );
  };

  const handleReject = (messageId: string) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, humanApprovalStatus: "rejected" as const } : m
      )
    );
  };

  const createBranch = (fromMessageId: string) => {
    const msgIndex = messages.findIndex((m) => m.id === fromMessageId);
    if (msgIndex < 0) return;

    const branchMessages = messages.slice(0, msgIndex + 1);
    const newBranch: ChatBranch = {
      id: `branch_${Date.now()}`,
      parentMessageId: fromMessageId,
      messages: branchMessages,
      label: `Branch from message ${msgIndex + 1}`,
    };

    setBranches((prev) => [...prev, newBranch]);
    setActiveBranchId(newBranch.id);
    setShowBranches(true);
  };

  const clearChat = () => {
    setMessages([]);
    setBranches([]);
    setActiveBranchId(null);
  };

  return (
    <div className="flex flex-col h-screen">
      {/* Header - glassmorphism */}
      <header className="flex-shrink-0 border-b glass-panel">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-emerald-500 to-cyan-500 rounded-xl shadow-lg shadow-emerald-500/20">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white flex items-center gap-2" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                AI Workspace Agent
                <Sparkles className="w-4 h-4 text-amber-400" />
              </h1>
              <p className="text-xs text-gray-400" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                Powered by Groq + LangChain | Google Workspace Integration
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {branches.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowBranches(!showBranches)}
                className="gap-1.5 text-gray-400"
              >
                <GitBranch className="w-4 h-4" />
                {branches.length}
              </Button>
            )}

            {messages.length > 0 && (
              <Button
                variant="ghost"
                size="sm"
                onClick={clearChat}
                className="gap-1.5 text-gray-400"
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            )}

            {status === "authenticated" && session?.user ? (
              <div className="flex items-center gap-2">
                <div className="text-right hidden sm:block">
                  <p className="text-xs font-medium text-gray-300">
                    {session.user.name}
                  </p>
                  <p className="text-xs text-gray-500">{session.user.email}</p>
                </div>
                {session.user.image && (
                  <img
                    src={session.user.image}
                    alt=""
                    className="w-8 h-8 rounded-full border border-white/20"
                  />
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => signOut()}
                  className="text-gray-400"
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => signIn("google")}
                className="gap-1.5 border-white/20 bg-white/5 hover:bg-white/10"
              >
                <LogIn className="w-4 h-4" />
                Sign in with Google
              </Button>
            )}
          </div>
        </div>
      </header>

      {/* Branch selector */}
      {showBranches && branches.length > 0 && (
        <div className="flex-shrink-0 border-b glass-panel px-4 py-2">
          <div className="max-w-5xl mx-auto flex items-center gap-2 overflow-x-auto">
            <Button
              variant={activeBranchId === null ? "default" : "ghost"}
              size="sm"
              onClick={() => setActiveBranchId(null)}
              className="gap-1.5 flex-shrink-0"
            >
              <MessageSquare className="w-3.5 h-3.5" />
              Main
            </Button>
            {branches.map((branch) => (
              <Button
                key={branch.id}
                variant={activeBranchId === branch.id ? "default" : "ghost"}
                size="sm"
                onClick={() => setActiveBranchId(branch.id)}
                className="gap-1.5 flex-shrink-0"
              >
                <GitBranch className="w-3.5 h-3.5" />
                {branch.label}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Messages area */}
      <div className="flex-1 overflow-hidden">
        <ScrollArea className="h-full">
          <div ref={scrollRef} className="max-w-5xl mx-auto px-4 py-6 h-full overflow-y-auto">
            {activeMessages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full min-h-[60vh] text-center">
                <div className="card-flashlight p-6 mb-6">
                  <div className="relative z-10">
                    <div className="p-4 bg-gradient-to-br from-emerald-500/20 to-cyan-500/20 rounded-2xl border border-emerald-500/20 inline-block">
                      <Bot className="w-12 h-12 text-emerald-400" />
                    </div>
                  </div>
                </div>
                <h2 className="text-3xl font-light text-white mb-2 tracking-tight" style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  Welcome to AI Workspace Agent
                </h2>
                <p className="text-gray-400 mb-8 max-w-md font-light">
                  I can help you manage your Google Workspace — emails, tasks,
                  calendar, drive, and contacts. Ask me anything!
                </p>

                {status !== "authenticated" && (
                  <div className="mb-8 card-flashlight p-5 max-w-md">
                    <div className="relative z-10">
                      <p className="text-sm text-amber-300 mb-3">
                        Sign in with Google to unlock full workspace integration
                      </p>
                      <Button
                        onClick={() => signIn("google")}
                        className="gap-2 bg-white text-gray-900 hover:bg-gray-100"
                      >
                        <svg className="w-4 h-4" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" />
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        Sign in with Google
                      </Button>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-lg">
                  {QUICK_ACTIONS.map((action) => (
                    <button
                      key={action.label}
                      onClick={() => sendMessage(action.prompt)}
                      className="card-flashlight flex items-center gap-2 px-4 py-3 text-left group cursor-pointer"
                    >
                      <div className="relative z-10 flex items-center gap-2">
                        <action.icon className="w-4 h-4 text-gray-400 group-hover:text-emerald-400 transition-colors" />
                        <span className="text-sm text-gray-300 group-hover:text-white transition-colors">
                          {action.label}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <>
                {activeMessages.map((message) => (
                  <div key={message.id} className="group relative">
                    <MessageBubble
                      message={message}
                      userImage={session?.user?.image || undefined}
                      onApprove={handleApprove}
                      onReject={handleReject}
                    />
                    {message.role === "assistant" && (
                      <div className="absolute top-0 right-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => createBranch(message.id)}
                          className="text-gray-500 hover:text-gray-300"
                          title="Branch conversation from here"
                        >
                          <GitBranch className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    )}
                  </div>
                ))}

                {/* Streaming / thinking state */}
                {isLoading && (
                  <div className="flex gap-3 mb-6 animate-in fade-in">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-cyan-500 flex items-center justify-center flex-shrink-0 mt-1">
                      <Bot className="w-4 h-4 text-white" />
                    </div>
                    <div className="flex-1 max-w-[85%]">
                      {thinkingState && (
                        <div className="glass-bubble rounded-2xl rounded-tl-sm px-4 py-3 mb-2">
                          <div className="flex items-center gap-2">
                            <Brain className="w-4 h-4 text-purple-400 thinking-glow" />
                            <span className="text-sm text-purple-300">{thinkingState}</span>
                          </div>
                        </div>
                      )}
                      {streamingContent ? (
                        <div className="glass-bubble rounded-2xl rounded-tl-sm px-4 py-3">
                          <div className="prose prose-invert prose-sm max-w-none">
                            <p className="text-gray-300 leading-relaxed whitespace-pre-wrap stream-token">{streamingContent}</p>
                          </div>
                        </div>
                      ) : !thinkingState ? (
                        <div className="glass-bubble rounded-2xl rounded-tl-sm px-4 py-3">
                          <div className="flex items-center gap-2">
                            <Loader2 className="w-4 h-4 text-emerald-400 animate-spin" />
                            <span className="text-sm text-gray-400">Thinking...</span>
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </ScrollArea>
      </div>

      {/* Input area - glassmorphism */}
      <div className="flex-shrink-0 border-t glass-panel">
        <div className="max-w-5xl mx-auto px-4 py-3">
          <div className="flex items-end gap-2">
            <div className="flex-1 relative">
              <textarea
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={
                  status === "authenticated"
                    ? "Ask me to check your emails, manage tasks, schedule events..."
                    : "Ask me anything or sign in to access Google Workspace..."
                }
                rows={1}
                className="w-full px-4 py-3 glass-input rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none resize-none min-h-[44px] max-h-[120px]"
                style={{ height: "auto" }}
                onInput={(e) => {
                  const target = e.target as HTMLTextAreaElement;
                  target.style.height = "auto";
                  target.style.height = Math.min(target.scrollHeight, 120) + "px";
                }}
              />
            </div>
            <Button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isLoading}
              className="h-[44px] px-4 bg-gradient-to-r from-emerald-500 to-cyan-500 hover:from-emerald-600 hover:to-cyan-600 text-white shadow-lg shadow-emerald-500/20"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </div>
          <p className="text-xs text-gray-600 mt-2 text-center">
            AI Workspace Agent uses Groq LLM with LangChain. Connected to Google Workspace via OAuth.
          </p>
        </div>
      </div>
    </div>
  );
}
