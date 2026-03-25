import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { runAgent } from "@/lib/agent";

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json();

    if (!messages || !Array.isArray(messages)) {
      return NextResponse.json({ error: "messages array required" }, { status: 400 });
    }

    const session = await getServerSession(authOptions) as Record<string, unknown> | null;
    const accessToken = (session?.accessToken as string) || null;
    const grantedScopes = (session?.scope as string) || "";

    // Use Server-Sent Events for streaming
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const send = (data: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        };

        try {
          // Send thinking state
          send({ type: "thinking", content: "Analyzing your request..." });

          const result = await runAgent(
            messages,
            accessToken,
            grantedScopes,
            (name, args) => {
              send({ type: "tool_start", name, args });
            },
            (name, result) => {
              send({ type: "tool_end", name, result, id: `tc_${Date.now()}`, status: "completed", args: {} });
            }
          );

          // If auth is required, send auth event
          if (result.requiresAuth) {
            send({ type: "auth_required", content: result.content, data: result.requiresAuth });
          }

          // Send reasoning if present
          if (result.reasoning) {
            send({ type: "reasoning", content: result.reasoning });
          }

          // Stream the content token by token for effect
          const words = result.content.split(" ");
          for (let i = 0; i < words.length; i++) {
            const token = (i === 0 ? "" : " ") + words[i];
            send({ type: "token", content: token });
            // Small delay between chunks for streaming effect
            await new Promise((resolve) => setTimeout(resolve, 15));
          }

          // Send complete event
          send({
            type: "complete",
            content: result.content,
            toolCalls: result.toolCalls,
            requiresAuth: result.requiresAuth,
            reasoning: result.reasoning,
          });

          controller.enqueue(encoder.encode("data: [DONE]\n\n"));
        } catch (error: unknown) {
          const errMsg = error instanceof Error ? error.message : "Internal server error";
          send({ type: "error", content: errMsg });
        } finally {
          controller.close();
        }
      },
    });

    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        Connection: "keep-alive",
      },
    });
  } catch (error: unknown) {
    console.error("Chat API error:", error);
    const errMsg = error instanceof Error ? error.message : "Internal server error";
    return NextResponse.json({ error: errMsg }, { status: 500 });
  }
}
