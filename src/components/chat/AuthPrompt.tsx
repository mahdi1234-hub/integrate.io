"use client";

import React from "react";
import { signIn } from "next-auth/react";
import {
  Shield,
  Mail,
  CheckSquare,
  Calendar,
  HardDrive,
  Users,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GOOGLE_SCOPES } from "@/types";

interface AuthPromptProps {
  tool: string;
  scopes: string[];
  authUrl: string;
}

const SERVICE_INFO: Record<
  string,
  { name: string; icon: React.ReactNode; color: string; description: string }
> = {
  gmail: {
    name: "Gmail",
    icon: <Mail className="w-5 h-5" />,
    color: "from-red-500/20 to-red-600/10 border-red-500/30",
    description: "Read, send, and manage your emails",
  },
  tasks: {
    name: "Google Tasks",
    icon: <CheckSquare className="w-5 h-5" />,
    color: "from-blue-500/20 to-blue-600/10 border-blue-500/30",
    description: "Create, update, and manage your task lists",
  },
  calendar: {
    name: "Google Calendar",
    icon: <Calendar className="w-5 h-5" />,
    color: "from-green-500/20 to-green-600/10 border-green-500/30",
    description: "View and manage your calendar events",
  },
  drive: {
    name: "Google Drive",
    icon: <HardDrive className="w-5 h-5" />,
    color: "from-yellow-500/20 to-yellow-600/10 border-yellow-500/30",
    description: "Access and search your files and documents",
  },
  contacts: {
    name: "Google Contacts",
    icon: <Users className="w-5 h-5" />,
    color: "from-purple-500/20 to-purple-600/10 border-purple-500/30",
    description: "View and manage your contacts",
  },
};

export function AuthPrompt({ tool, scopes }: AuthPromptProps) {
  const info = SERVICE_INFO[tool] || {
    name: tool,
    icon: <Shield className="w-5 h-5" />,
    color: "from-gray-500/20 to-gray-600/10 border-gray-500/30",
    description: "Connect to access this service",
  };

  const handleConnect = () => {
    // Store the pending message in localStorage so after redirect we auto-resend
    // Find the last user message from the chat
    const userBubbles = document.querySelectorAll("[data-user-message]");
    const lastUserMessage = userBubbles.length > 0 ? userBubbles[userBubbles.length - 1]?.getAttribute("data-user-message") : null;
    if (lastUserMessage) {
      localStorage.setItem("pendingMessage", lastUserMessage);
    }
    localStorage.setItem("pendingTool", tool);

    // Build the full scope string: base scopes + requested tool scopes
    const baseScopes = [
      "openid",
      "https://www.googleapis.com/auth/userinfo.email",
      "https://www.googleapis.com/auth/userinfo.profile",
    ];
    const toolScope = GOOGLE_SCOPES[tool]?.scope;
    const allScopes = [...baseScopes, ...(toolScope ? [toolScope] : scopes)];
    const scopeString = Array.from(new Set(allScopes)).join(" ");

    // Use NextAuth's signIn with the required scopes
    signIn("google", { callbackUrl: "/?authSuccess=true" }, {
      scope: scopeString,
      access_type: "offline",
      prompt: "consent",
    });
  };

  return (
    <div
      className={`bg-gradient-to-r ${info.color} border rounded-xl p-5 my-3 backdrop-blur-sm`}
    >
      <div className="flex items-start gap-4">
        <div className="p-2.5 bg-white/10 rounded-lg text-white">{info.icon}</div>
        <div className="flex-1">
          <h3 className="text-base font-semibold text-white mb-1">
            Connect {info.name}
          </h3>
          <p className="text-sm text-gray-300 mb-4">{info.description}</p>

          <div className="flex items-center gap-2 text-xs text-gray-400 mb-4">
            <Shield className="w-3.5 h-3.5" />
            <span>
              Secure OAuth 2.0 authentication. Your credentials are never stored by
              this agent.
            </span>
          </div>

          <Button variant="default" size="sm" className="gap-2" onClick={handleConnect}>
            <ExternalLink className="w-4 h-4" />
            Connect {info.name}
          </Button>
        </div>
      </div>
    </div>
  );
}
