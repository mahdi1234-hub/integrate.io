import { google } from "googleapis";
import { OAuth2Client } from "google-auth-library";

function getOAuth2Client(accessToken: string): OAuth2Client {
  const oauth2Client = new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET
  );
  oauth2Client.setCredentials({ access_token: accessToken });
  return oauth2Client;
}

// ========== GMAIL TOOLS ==========

export async function listEmails(accessToken: string, maxResults: number = 10, query?: string) {
  const auth = getOAuth2Client(accessToken);
  const gmail = google.gmail({ version: "v1", auth });

  const res = await gmail.users.messages.list({
    userId: "me",
    maxResults,
    q: query || "",
  });

  if (!res.data.messages) return [];

  const emails = await Promise.all(
    res.data.messages.map(async (msg) => {
      const detail = await gmail.users.messages.get({
        userId: "me",
        id: msg.id!,
        format: "metadata",
        metadataHeaders: ["From", "To", "Subject", "Date"],
      });

      const headers = detail.data.payload?.headers || [];
      const getHeader = (name: string) =>
        headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value || "";

      return {
        id: msg.id,
        threadId: msg.threadId,
        subject: getHeader("Subject"),
        from: getHeader("From"),
        to: getHeader("To"),
        date: getHeader("Date"),
        snippet: detail.data.snippet,
        labelIds: detail.data.labelIds,
      };
    })
  );

  return emails;
}

export async function getEmail(accessToken: string, messageId: string) {
  const auth = getOAuth2Client(accessToken);
  const gmail = google.gmail({ version: "v1", auth });

  const res = await gmail.users.messages.get({
    userId: "me",
    id: messageId,
    format: "full",
  });

  const headers = res.data.payload?.headers || [];
  const getHeader = (name: string) =>
    headers.find((h) => h.name?.toLowerCase() === name.toLowerCase())?.value || "";

  function getBody(payload: typeof res.data.payload): string {
    if (payload?.body?.data) {
      return Buffer.from(payload.body.data, "base64").toString("utf-8");
    }
    if (payload?.parts) {
      for (const part of payload.parts) {
        if (part.mimeType === "text/plain" && part.body?.data) {
          return Buffer.from(part.body.data, "base64").toString("utf-8");
        }
      }
      for (const part of payload.parts) {
        if (part.mimeType === "text/html" && part.body?.data) {
          return Buffer.from(part.body.data, "base64").toString("utf-8");
        }
      }
    }
    return "";
  }

  return {
    id: res.data.id,
    threadId: res.data.threadId,
    subject: getHeader("Subject"),
    from: getHeader("From"),
    to: getHeader("To"),
    date: getHeader("Date"),
    body: getBody(res.data.payload),
    labelIds: res.data.labelIds,
  };
}

export async function sendEmail(
  accessToken: string,
  to: string,
  subject: string,
  body: string
) {
  const auth = getOAuth2Client(accessToken);
  const gmail = google.gmail({ version: "v1", auth });

  const message = [
    `To: ${to}`,
    `Subject: ${subject}`,
    "Content-Type: text/html; charset=utf-8",
    "",
    body,
  ].join("\n");

  const encodedMessage = Buffer.from(message)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  const res = await gmail.users.messages.send({
    userId: "me",
    requestBody: {
      raw: encodedMessage,
    },
  });

  return { id: res.data.id, threadId: res.data.threadId };
}

// ========== GOOGLE TASKS TOOLS ==========

export async function listTaskLists(accessToken: string) {
  const auth = getOAuth2Client(accessToken);
  const tasks = google.tasks({ version: "v1", auth });

  const res = await tasks.tasklists.list({ maxResults: 100 });
  return res.data.items || [];
}

export async function listTasks(accessToken: string, taskListId: string = "@default") {
  const auth = getOAuth2Client(accessToken);
  const tasks = google.tasks({ version: "v1", auth });

  const res = await tasks.tasks.list({
    tasklist: taskListId,
    maxResults: 100,
    showCompleted: true,
    showHidden: true,
  });

  return res.data.items || [];
}

export async function createTask(
  accessToken: string,
  title: string,
  notes?: string,
  due?: string,
  taskListId: string = "@default"
) {
  const auth = getOAuth2Client(accessToken);
  const tasks = google.tasks({ version: "v1", auth });

  const res = await tasks.tasks.insert({
    tasklist: taskListId,
    requestBody: {
      title,
      notes,
      due: due ? new Date(due).toISOString() : undefined,
    },
  });

  return res.data;
}

export async function updateTask(
  accessToken: string,
  taskId: string,
  updates: { title?: string; notes?: string; status?: string; due?: string },
  taskListId: string = "@default"
) {
  const auth = getOAuth2Client(accessToken);
  const tasks = google.tasks({ version: "v1", auth });

  const res = await tasks.tasks.patch({
    tasklist: taskListId,
    task: taskId,
    requestBody: {
      title: updates.title,
      notes: updates.notes,
      status: updates.status,
      due: updates.due ? new Date(updates.due).toISOString() : undefined,
    },
  });

  return res.data;
}

export async function deleteTask(
  accessToken: string,
  taskId: string,
  taskListId: string = "@default"
) {
  const auth = getOAuth2Client(accessToken);
  const tasks = google.tasks({ version: "v1", auth });

  await tasks.tasks.delete({
    tasklist: taskListId,
    task: taskId,
  });

  return { success: true };
}

// ========== GOOGLE CALENDAR TOOLS ==========

export async function listCalendarEvents(
  accessToken: string,
  maxResults: number = 10,
  timeMin?: string
) {
  const auth = getOAuth2Client(accessToken);
  const calendar = google.calendar({ version: "v3", auth });

  const res = await calendar.events.list({
    calendarId: "primary",
    maxResults,
    timeMin: timeMin || new Date().toISOString(),
    singleEvents: true,
    orderBy: "startTime",
  });

  return (res.data.items || []).map((event) => ({
    id: event.id,
    summary: event.summary,
    description: event.description,
    start: event.start,
    end: event.end,
    location: event.location,
    status: event.status,
    htmlLink: event.htmlLink,
    attendees: event.attendees?.map((a) => ({
      email: a.email,
      responseStatus: a.responseStatus,
    })),
  }));
}

export async function createCalendarEvent(
  accessToken: string,
  summary: string,
  start: string,
  end: string,
  description?: string,
  location?: string,
  attendees?: string[]
) {
  const auth = getOAuth2Client(accessToken);
  const calendar = google.calendar({ version: "v3", auth });

  const res = await calendar.events.insert({
    calendarId: "primary",
    requestBody: {
      summary,
      description,
      location,
      start: { dateTime: start, timeZone: "UTC" },
      end: { dateTime: end, timeZone: "UTC" },
      attendees: attendees?.map((email) => ({ email })),
    },
  });

  return {
    id: res.data.id,
    summary: res.data.summary,
    htmlLink: res.data.htmlLink,
    start: res.data.start,
    end: res.data.end,
  };
}

export async function deleteCalendarEvent(accessToken: string, eventId: string) {
  const auth = getOAuth2Client(accessToken);
  const calendar = google.calendar({ version: "v3", auth });

  await calendar.events.delete({
    calendarId: "primary",
    eventId,
  });

  return { success: true };
}

// ========== GOOGLE DRIVE TOOLS ==========

export async function listDriveFiles(
  accessToken: string,
  maxResults: number = 10,
  query?: string
) {
  const auth = getOAuth2Client(accessToken);
  const drive = google.drive({ version: "v3", auth });

  const res = await drive.files.list({
    pageSize: maxResults,
    q: query || undefined,
    fields: "files(id, name, mimeType, size, modifiedTime, webViewLink, iconLink, owners)",
    orderBy: "modifiedTime desc",
  });

  return res.data.files || [];
}

export async function searchDriveFiles(accessToken: string, searchQuery: string) {
  return listDriveFiles(accessToken, 20, `name contains '${searchQuery}' or fullText contains '${searchQuery}'`);
}

// ========== GOOGLE CONTACTS TOOLS ==========

export async function listContacts(accessToken: string, maxResults: number = 20) {
  const auth = getOAuth2Client(accessToken);
  const people = google.people({ version: "v1", auth });

  const res = await people.people.connections.list({
    resourceName: "people/me",
    pageSize: maxResults,
    personFields: "names,emailAddresses,phoneNumbers,organizations",
  });

  return (res.data.connections || []).map((person) => ({
    resourceName: person.resourceName,
    name: person.names?.[0]?.displayName,
    email: person.emailAddresses?.[0]?.value,
    phone: person.phoneNumbers?.[0]?.value,
    organization: person.organizations?.[0]?.name,
  }));
}

export async function searchContacts(accessToken: string, query: string) {
  const auth = getOAuth2Client(accessToken);
  const people = google.people({ version: "v1", auth });

  const res = await people.people.searchContacts({
    query,
    readMask: "names,emailAddresses,phoneNumbers,organizations",
  });

  return (res.data.results || []).map((result) => ({
    resourceName: result.person?.resourceName,
    name: result.person?.names?.[0]?.displayName,
    email: result.person?.emailAddresses?.[0]?.value,
    phone: result.person?.phoneNumbers?.[0]?.value,
    organization: result.person?.organizations?.[0]?.name,
  }));
}

// ========== USER PROFILE ==========

export async function getUserProfile(accessToken: string) {
  const auth = getOAuth2Client(accessToken);
  const oauth2 = google.oauth2({ version: "v2", auth });

  const res = await oauth2.userinfo.get();
  return {
    id: res.data.id,
    email: res.data.email,
    name: res.data.name,
    picture: res.data.picture,
  };
}
