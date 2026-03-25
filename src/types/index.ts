export type MessageRole = "user" | "assistant" | "system" | "tool";

export interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
  status: "pending" | "running" | "completed" | "error";
  result?: string;
}

export interface ChatMessage {
  id: string;
  role: MessageRole;
  content: string;
  timestamp: Date;
  toolCalls?: ToolCall[];
  reasoning?: string;
  structuredOutput?: Record<string, unknown>;
  requiresAuth?: {
    tool: string;
    scopes: string[];
    authUrl: string;
  };
  branchId?: string;
  parentId?: string;
  humanApprovalRequired?: boolean;
  humanApprovalStatus?: "pending" | "approved" | "rejected";
}

export interface ChatBranch {
  id: string;
  parentMessageId: string;
  messages: ChatMessage[];
  label: string;
}

export interface GoogleScope {
  name: string;
  scope: string;
  description: string;
  icon: string;
}

export const GOOGLE_SCOPES: Record<string, GoogleScope> = {
  gmail: {
    name: "Gmail",
    scope: "https://mail.google.com/",
    description: "Read, send, and manage emails",
    icon: "Mail",
  },
  tasks: {
    name: "Google Tasks",
    scope: "https://www.googleapis.com/auth/tasks",
    description: "Create, read, update, and delete tasks",
    icon: "CheckSquare",
  },
  calendar: {
    name: "Google Calendar",
    scope: "https://www.googleapis.com/auth/calendar",
    description: "Manage calendar events",
    icon: "Calendar",
  },
  drive: {
    name: "Google Drive",
    scope: "https://www.googleapis.com/auth/drive",
    description: "Access and manage files",
    icon: "HardDrive",
  },
  contacts: {
    name: "Google Contacts",
    scope: "https://www.googleapis.com/auth/contacts",
    description: "Access and manage contacts",
    icon: "Users",
  },
  sheets: {
    name: "Google Sheets",
    scope: "https://www.googleapis.com/auth/spreadsheets",
    description: "Read and write spreadsheets",
    icon: "Table",
  },
  docs: {
    name: "Google Docs",
    scope: "https://www.googleapis.com/auth/documents",
    description: "Read and write documents",
    icon: "FileText",
  },
};
