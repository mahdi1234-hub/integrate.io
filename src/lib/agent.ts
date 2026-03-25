import { ChatGroq } from "@langchain/groq";
import { HumanMessage, AIMessage, SystemMessage, ToolMessage } from "@langchain/core/messages";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import {
  listEmails,
  getEmail,
  sendEmail,
  listTaskLists,
  listTasks,
  createTask,
  updateTask,
  deleteTask,
  listCalendarEvents,
  createCalendarEvent,
  deleteCalendarEvent,
  listDriveFiles,
  searchDriveFiles,
  listContacts,
  searchContacts,
  getUserProfile,
} from "./google-tools";
import { GOOGLE_SCOPES } from "@/types";

function getRequiredScopes(toolName: string): string[] {
  const scopeMap: Record<string, string[]> = {
    list_emails: [GOOGLE_SCOPES.gmail.scope],
    get_email: [GOOGLE_SCOPES.gmail.scope],
    send_email: [GOOGLE_SCOPES.gmail.scope],
    search_emails: [GOOGLE_SCOPES.gmail.scope],
    list_task_lists: [GOOGLE_SCOPES.tasks.scope],
    list_tasks: [GOOGLE_SCOPES.tasks.scope],
    create_task: [GOOGLE_SCOPES.tasks.scope],
    update_task: [GOOGLE_SCOPES.tasks.scope],
    delete_task: [GOOGLE_SCOPES.tasks.scope],
    list_calendar_events: [GOOGLE_SCOPES.calendar.scope],
    create_calendar_event: [GOOGLE_SCOPES.calendar.scope],
    delete_calendar_event: [GOOGLE_SCOPES.calendar.scope],
    list_drive_files: [GOOGLE_SCOPES.drive.scope],
    search_drive_files: [GOOGLE_SCOPES.drive.scope],
    list_contacts: [GOOGLE_SCOPES.contacts.scope],
    search_contacts: [GOOGLE_SCOPES.contacts.scope],
    get_user_profile: [],
  };
  return scopeMap[toolName] || [];
}

function getToolServiceName(toolName: string): string {
  if (toolName.includes("email") || toolName.includes("gmail")) return "gmail";
  if (toolName.includes("task")) return "tasks";
  if (toolName.includes("calendar") || toolName.includes("event")) return "calendar";
  if (toolName.includes("drive") || toolName.includes("file")) return "drive";
  if (toolName.includes("contact")) return "contacts";
  return "gmail";
}

function hasRequiredScopes(grantedScopes: string, requiredScopes: string[]): boolean {
  if (requiredScopes.length === 0) return true;
  const granted = grantedScopes.split(" ");
  return requiredScopes.every((s) => granted.includes(s));
}

function createGoogleTools(accessToken: string) {
  const listEmailsTool = tool(
    async ({ maxResults, query }) => {
      const emails = await listEmails(accessToken, maxResults, query);
      return JSON.stringify(emails, null, 2);
    },
    {
      name: "list_emails",
      description: "List recent emails from Gmail inbox. Use query to filter (e.g., 'is:unread', 'from:someone@example.com', 'subject:meeting').",
      schema: z.object({
        maxResults: z.number().optional().default(10).describe("Maximum number of emails to return"),
        query: z.string().optional().default("").describe("Gmail search query"),
      }),
    }
  );

  const getEmailTool = tool(
    async ({ messageId }) => {
      const email = await getEmail(accessToken, messageId);
      return JSON.stringify(email, null, 2);
    },
    {
      name: "get_email",
      description: "Get full details of a specific email by its message ID, including the body content.",
      schema: z.object({
        messageId: z.string().describe("The Gmail message ID"),
      }),
    }
  );

  const sendEmailTool = tool(
    async ({ to, subject, body }) => {
      const result = await sendEmail(accessToken, to, subject, body);
      return JSON.stringify(result, null, 2);
    },
    {
      name: "send_email",
      description: "Send an email via Gmail.",
      schema: z.object({
        to: z.string().describe("Recipient email address"),
        subject: z.string().describe("Email subject"),
        body: z.string().describe("Email body (HTML supported)"),
      }),
    }
  );

  const listTaskListsTool = tool(
    async () => {
      const taskLists = await listTaskLists(accessToken);
      return JSON.stringify(taskLists, null, 2);
    },
    {
      name: "list_task_lists",
      description: "List all Google Task lists.",
      schema: z.object({}),
    }
  );

  const listTasksTool = tool(
    async ({ taskListId }) => {
      const tasks = await listTasks(accessToken, taskListId);
      return JSON.stringify(tasks, null, 2);
    },
    {
      name: "list_tasks",
      description: "List tasks from a specific task list.",
      schema: z.object({
        taskListId: z.string().optional().default("@default").describe("Task list ID (use '@default' for default list)"),
      }),
    }
  );

  const createTaskTool = tool(
    async ({ title, notes, due, taskListId }) => {
      const task = await createTask(accessToken, title, notes, due, taskListId);
      return JSON.stringify(task, null, 2);
    },
    {
      name: "create_task",
      description: "Create a new task in Google Tasks.",
      schema: z.object({
        title: z.string().describe("Task title"),
        notes: z.string().optional().describe("Task notes/description"),
        due: z.string().optional().describe("Due date in ISO format"),
        taskListId: z.string().optional().default("@default").describe("Task list ID"),
      }),
    }
  );

  const updateTaskTool = tool(
    async ({ taskId, title, notes, status, due, taskListId }) => {
      const task = await updateTask(
        accessToken,
        taskId,
        { title, notes, status, due },
        taskListId
      );
      return JSON.stringify(task, null, 2);
    },
    {
      name: "update_task",
      description: "Update an existing task in Google Tasks.",
      schema: z.object({
        taskId: z.string().describe("Task ID to update"),
        title: z.string().optional().describe("New title"),
        notes: z.string().optional().describe("New notes"),
        status: z.string().optional().describe("Status: 'needsAction' or 'completed'"),
        due: z.string().optional().describe("New due date in ISO format"),
        taskListId: z.string().optional().default("@default").describe("Task list ID"),
      }),
    }
  );

  const deleteTaskTool = tool(
    async ({ taskId, taskListId }) => {
      const result = await deleteTask(accessToken, taskId, taskListId);
      return JSON.stringify(result, null, 2);
    },
    {
      name: "delete_task",
      description: "Delete a task from Google Tasks.",
      schema: z.object({
        taskId: z.string().describe("Task ID to delete"),
        taskListId: z.string().optional().default("@default").describe("Task list ID"),
      }),
    }
  );

  const listCalendarEventsTool = tool(
    async ({ maxResults, timeMin }) => {
      const events = await listCalendarEvents(accessToken, maxResults, timeMin);
      return JSON.stringify(events, null, 2);
    },
    {
      name: "list_calendar_events",
      description: "List upcoming Google Calendar events.",
      schema: z.object({
        maxResults: z.number().optional().default(10).describe("Maximum number of events"),
        timeMin: z.string().optional().describe("Start time filter in ISO format"),
      }),
    }
  );

  const createCalendarEventTool = tool(
    async ({ summary, start, end, description, location, attendees }) => {
      const event = await createCalendarEvent(
        accessToken,
        summary,
        start,
        end,
        description,
        location,
        attendees
      );
      return JSON.stringify(event, null, 2);
    },
    {
      name: "create_calendar_event",
      description: "Create a new Google Calendar event.",
      schema: z.object({
        summary: z.string().describe("Event title"),
        start: z.string().describe("Start time in ISO format"),
        end: z.string().describe("End time in ISO format"),
        description: z.string().optional().describe("Event description"),
        location: z.string().optional().describe("Event location"),
        attendees: z.array(z.string()).optional().describe("List of attendee emails"),
      }),
    }
  );

  const deleteCalendarEventTool = tool(
    async ({ eventId }) => {
      const result = await deleteCalendarEvent(accessToken, eventId);
      return JSON.stringify(result, null, 2);
    },
    {
      name: "delete_calendar_event",
      description: "Delete a Google Calendar event.",
      schema: z.object({
        eventId: z.string().describe("Event ID to delete"),
      }),
    }
  );

  const listDriveFilesTool = tool(
    async ({ maxResults, query }) => {
      const files = await listDriveFiles(accessToken, maxResults, query);
      return JSON.stringify(files, null, 2);
    },
    {
      name: "list_drive_files",
      description: "List files in Google Drive.",
      schema: z.object({
        maxResults: z.number().optional().default(10).describe("Maximum files to return"),
        query: z.string().optional().describe("Drive search query"),
      }),
    }
  );

  const searchDriveFilesTool = tool(
    async ({ searchQuery }) => {
      const files = await searchDriveFiles(accessToken, searchQuery);
      return JSON.stringify(files, null, 2);
    },
    {
      name: "search_drive_files",
      description: "Search for files in Google Drive by name or content.",
      schema: z.object({
        searchQuery: z.string().describe("Search query"),
      }),
    }
  );

  const listContactsTool = tool(
    async ({ maxResults }) => {
      const contacts = await listContacts(accessToken, maxResults);
      return JSON.stringify(contacts, null, 2);
    },
    {
      name: "list_contacts",
      description: "List Google contacts.",
      schema: z.object({
        maxResults: z.number().optional().default(20).describe("Maximum contacts to return"),
      }),
    }
  );

  const searchContactsTool = tool(
    async ({ query }) => {
      const contacts = await searchContacts(accessToken, query);
      return JSON.stringify(contacts, null, 2);
    },
    {
      name: "search_contacts",
      description: "Search Google contacts by name or email.",
      schema: z.object({
        query: z.string().describe("Search query"),
      }),
    }
  );

  const getUserProfileTool = tool(
    async () => {
      const profile = await getUserProfile(accessToken);
      return JSON.stringify(profile, null, 2);
    },
    {
      name: "get_user_profile",
      description: "Get the authenticated user's Google profile information.",
      schema: z.object({}),
    }
  );

  return [
    listEmailsTool,
    getEmailTool,
    sendEmailTool,
    listTaskListsTool,
    listTasksTool,
    createTaskTool,
    updateTaskTool,
    deleteTaskTool,
    listCalendarEventsTool,
    createCalendarEventTool,
    deleteCalendarEventTool,
    listDriveFilesTool,
    searchDriveFilesTool,
    listContactsTool,
    searchContactsTool,
    getUserProfileTool,
  ];
}

const SYSTEM_PROMPT = `You are an advanced AI assistant powered by Groq, integrated with Google Workspace. You help users manage their emails, tasks, calendar events, files, and contacts.

## Your Capabilities
- **Gmail**: Read, search, and send emails
- **Google Tasks**: Create, list, update, and delete tasks
- **Google Calendar**: View upcoming events, create and delete events
- **Google Drive**: List and search files
- **Google Contacts**: List and search contacts
- **User Profile**: Get user identity info

## Chain of Thought
Before executing any tool, briefly explain your reasoning:
1. What the user is asking for
2. Which tool(s) you'll use and why
3. Any assumptions you're making

## Human-in-the-Loop
For destructive or sensitive actions (delete, send email, create events with attendees), always:
1. Explain what you're about to do
2. Ask for explicit confirmation before proceeding
3. Only execute after the user confirms

## Guidelines
1. When the user asks about emails, tasks, calendar, drive, or contacts, use the appropriate tools.
2. Always present information in a clean, organized manner using Markdown.
3. When listing items, use tables or numbered lists for clarity.
4. If a tool call fails due to authentication, inform the user they need to connect the specific Google service.
5. Be proactive - if a user asks "what's new", check their latest emails and upcoming events.
6. Format dates and times in a human-readable way.
7. When showing emails, include sender, subject, date, and a snippet.
8. Be conversational but efficient. Don't repeat information unnecessarily.
9. If you need to perform multiple related operations, do them efficiently.

## Response Format
- Use **bold** for emphasis
- Use \`code\` for IDs and technical details
- Use tables for structured data
- Use > blockquotes for email content
- Use --- for separators between sections
`;

export interface AgentResult {
  content: string;
  toolCalls: Array<{
    id: string;
    name: string;
    args: Record<string, unknown>;
    result: string;
    status: "completed" | "error";
  }>;
  reasoning?: string;
  requiresAuth?: {
    tool: string;
    scopes: string[];
    authUrl: string;
  };
}

export async function runAgent(
  messages: Array<{ role: string; content: string }>,
  accessToken: string | null,
  grantedScopes: string,
  onToolStart?: (toolName: string, args: Record<string, unknown>) => void,
  onToolEnd?: (toolName: string, result: string) => void
): Promise<AgentResult> {
  const llm = new ChatGroq({
    apiKey: process.env.GROQ_API_KEY,
    model: "llama-3.3-70b-versatile",
    temperature: 0.7,
    maxTokens: 4096,
  });

  const toolCalls: AgentResult["toolCalls"] = [];

  // Check if the user's message requires Google tools
  const lastMessage = messages[messages.length - 1]?.content || "";

  // Determine which tools might be needed based on the message
  const toolKeywords: Record<string, string[]> = {
    gmail: ["email", "mail", "inbox", "send", "message", "gmail", "unread"],
    tasks: ["task", "todo", "to-do", "checklist", "remind"],
    calendar: ["calendar", "event", "meeting", "schedule", "appointment"],
    drive: ["drive", "file", "document", "folder", "upload"],
    contacts: ["contact", "people", "phone", "address book"],
  };

  const lowerMessage = lastMessage.toLowerCase();
  let neededService: string | null = null;
  for (const [service, keywords] of Object.entries(toolKeywords)) {
    if (keywords.some((k) => lowerMessage.includes(k))) {
      neededService = service;
      break;
    }
  }

  // If a Google service is needed but no access token, request auth
  if (neededService && !accessToken) {
    const scopeInfo = GOOGLE_SCOPES[neededService];
    if (scopeInfo) {
      const authUrl = `/api/auth/google-scope?scopes=${encodeURIComponent(scopeInfo.scope)}&callbackUrl=/`;
      return {
        content: `To help you with **${scopeInfo.name}**, I need access to your Google account. Please click the button below to connect **${scopeInfo.name}**.`,
        toolCalls: [],
        requiresAuth: {
          tool: neededService,
          scopes: [scopeInfo.scope],
          authUrl,
        },
      };
    }
  }

  // If a Google service is needed, check scopes
  if (neededService && accessToken && grantedScopes) {
    const scopeInfo = GOOGLE_SCOPES[neededService];
    if (scopeInfo && !hasRequiredScopes(grantedScopes, [scopeInfo.scope])) {
      const authUrl = `/api/auth/google-scope?scopes=${encodeURIComponent(scopeInfo.scope)}&callbackUrl=/`;
      return {
        content: `To access **${scopeInfo.name}**, I need additional permissions. Please click the button below to grant access to **${scopeInfo.name}**.`,
        toolCalls: [],
        requiresAuth: {
          tool: neededService,
          scopes: [scopeInfo.scope],
          authUrl,
        },
      };
    }
  }

  // Create tools if we have an access token
  const tools = accessToken ? createGoogleTools(accessToken) : [];

  const llmWithTools = tools.length > 0 ? llm.bindTools(tools) : llm;

  // Build message history
  const langchainMessages = [
    new SystemMessage(SYSTEM_PROMPT),
    ...messages.map((m) => {
      if (m.role === "user") return new HumanMessage(m.content);
      return new AIMessage(m.content);
    }),
  ];

  try {
    // First LLM call
    const response = await llmWithTools.invoke(langchainMessages);

    // Check if the model wants to call tools
    if (response.tool_calls && response.tool_calls.length > 0) {
      const toolResults: ToolMessage[] = [];

      for (const tc of response.tool_calls) {
        const toolName = tc.name;
        const toolArgs = tc.args as Record<string, unknown>;
        const toolId = tc.id || `tool_${Date.now()}`;

        onToolStart?.(toolName, toolArgs);

        // Check if we have the required scopes for this tool
        const requiredScopes = getRequiredScopes(toolName);
        if (requiredScopes.length > 0 && (!grantedScopes || !hasRequiredScopes(grantedScopes, requiredScopes))) {
          const serviceName = getToolServiceName(toolName);
          const scopeInfo = GOOGLE_SCOPES[serviceName];
          const authUrl = `/api/auth/google-scope?scopes=${encodeURIComponent(requiredScopes.join(","))}&callbackUrl=/`;

          toolCalls.push({
            id: toolId,
            name: toolName,
            args: toolArgs,
            result: `Authentication required for ${scopeInfo?.name || serviceName}`,
            status: "error",
          });

          return {
            content: `I tried to use **${toolName}** but need additional permissions. Please connect **${scopeInfo?.name || serviceName}** first.`,
            toolCalls,
            requiresAuth: {
              tool: serviceName,
              scopes: requiredScopes,
              authUrl,
            },
          };
        }

        try {
          // Find and execute the tool
          const toolFn = tools.find((t) => t.name === toolName);
          if (toolFn) {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const result = await (toolFn as any).invoke(toolArgs);
            const resultStr = typeof result === "string" ? result : JSON.stringify(result);

            toolCalls.push({
              id: toolId,
              name: toolName,
              args: toolArgs,
              result: resultStr,
              status: "completed",
            });

            onToolEnd?.(toolName, resultStr);

            toolResults.push(
              new ToolMessage({
                content: resultStr,
                tool_call_id: toolId,
              })
            );
          }
        } catch (error: unknown) {
          const errMsg = error instanceof Error ? error.message : "Unknown error";
          toolCalls.push({
            id: toolId,
            name: toolName,
            args: toolArgs,
            result: errMsg,
            status: "error",
          });

          onToolEnd?.(toolName, `Error: ${errMsg}`);

          toolResults.push(
            new ToolMessage({
              content: `Error: ${errMsg}`,
              tool_call_id: toolId,
            })
          );
        }
      }

      // Second LLM call with tool results
      const finalResponse = await llm.invoke([
        ...langchainMessages,
        response,
        ...toolResults,
      ]);

      return {
        content: typeof finalResponse.content === "string" ? finalResponse.content : JSON.stringify(finalResponse.content),
        toolCalls,
      };
    }

    // No tool calls - just return the response
    return {
      content: typeof response.content === "string" ? response.content : JSON.stringify(response.content),
      toolCalls: [],
    };
  } catch (error: unknown) {
    const errMsg = error instanceof Error ? error.message : "Unknown error";
    console.error("Agent error:", errMsg);

    return {
      content: `I encountered an error: ${errMsg}. Please try again.`,
      toolCalls,
    };
  }
}
