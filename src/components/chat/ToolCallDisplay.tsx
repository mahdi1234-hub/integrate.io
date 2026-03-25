"use client";

import React, { useState } from "react";
import {
  Wrench,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronRight,
  Loader2,
  Mail,
  CheckSquare,
  Calendar,
  HardDrive,
  Users,
  User,
} from "lucide-react";

interface ToolCallProps {
  name: string;
  args: Record<string, unknown>;
  result?: string;
  status: "pending" | "running" | "completed" | "error";
}

const TOOL_ICONS: Record<string, React.ReactNode> = {
  list_emails: <Mail className="w-4 h-4" />,
  get_email: <Mail className="w-4 h-4" />,
  send_email: <Mail className="w-4 h-4" />,
  list_task_lists: <CheckSquare className="w-4 h-4" />,
  list_tasks: <CheckSquare className="w-4 h-4" />,
  create_task: <CheckSquare className="w-4 h-4" />,
  update_task: <CheckSquare className="w-4 h-4" />,
  delete_task: <CheckSquare className="w-4 h-4" />,
  list_calendar_events: <Calendar className="w-4 h-4" />,
  create_calendar_event: <Calendar className="w-4 h-4" />,
  delete_calendar_event: <Calendar className="w-4 h-4" />,
  list_drive_files: <HardDrive className="w-4 h-4" />,
  search_drive_files: <HardDrive className="w-4 h-4" />,
  list_contacts: <Users className="w-4 h-4" />,
  search_contacts: <Users className="w-4 h-4" />,
  get_user_profile: <User className="w-4 h-4" />,
};

const TOOL_LABELS: Record<string, string> = {
  list_emails: "Fetching emails",
  get_email: "Reading email",
  send_email: "Sending email",
  list_task_lists: "Loading task lists",
  list_tasks: "Fetching tasks",
  create_task: "Creating task",
  update_task: "Updating task",
  delete_task: "Deleting task",
  list_calendar_events: "Checking calendar",
  create_calendar_event: "Creating event",
  delete_calendar_event: "Deleting event",
  list_drive_files: "Browsing Drive",
  search_drive_files: "Searching Drive",
  list_contacts: "Loading contacts",
  search_contacts: "Searching contacts",
  get_user_profile: "Getting profile",
};

export function ToolCallDisplay({ name, args, result, status }: ToolCallProps) {
  const [expanded, setExpanded] = useState(false);

  const icon = TOOL_ICONS[name] || <Wrench className="w-4 h-4" />;
  const label = TOOL_LABELS[name] || name;

  const statusIcon =
    status === "completed" ? (
      <CheckCircle2 className="w-4 h-4 text-green-400" />
    ) : status === "error" ? (
      <XCircle className="w-4 h-4 text-red-400" />
    ) : status === "running" ? (
      <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
    ) : (
      <Loader2 className="w-4 h-4 text-gray-500" />
    );

  const statusColor =
    status === "completed"
      ? "border-green-500/30 bg-green-500/5"
      : status === "error"
      ? "border-red-500/30 bg-red-500/5"
      : status === "running"
      ? "border-blue-500/30 bg-blue-500/5"
      : "border-gray-700 bg-gray-800/50";

  return (
    <div className={`border rounded-lg my-2 ${statusColor} transition-all duration-300`}>
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-white/5 rounded-lg transition-colors"
      >
        <span className="text-gray-400">{icon}</span>
        <span className="flex-1 text-sm font-medium text-gray-200">{label}</span>
        {Object.keys(args).length > 0 && (
          <span className="text-xs text-gray-500 font-mono">
            {Object.entries(args)
              .filter(([, v]) => v !== undefined && v !== "")
              .map(([k, v]) => `${k}=${typeof v === "string" && v.length > 20 ? v.slice(0, 20) + "..." : v}`)
              .join(", ")}
          </span>
        )}
        {statusIcon}
        {expanded ? (
          <ChevronDown className="w-4 h-4 text-gray-500" />
        ) : (
          <ChevronRight className="w-4 h-4 text-gray-500" />
        )}
      </button>

      {expanded && result && (
        <div className="px-4 pb-3 border-t border-gray-700/50">
          <div className="mt-2 max-h-60 overflow-y-auto">
            <pre className="text-xs font-mono text-gray-400 whitespace-pre-wrap break-words">
              {(() => {
                try {
                  return JSON.stringify(JSON.parse(result), null, 2);
                } catch {
                  return result;
                }
              })()}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
