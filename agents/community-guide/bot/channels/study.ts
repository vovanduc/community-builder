import { defineChannel, POST } from "@grok/agent-sdk/channels";
import * as z from "zod/v4";

// Loopback study inbox. Hosting answers 202 before the handler's body is
// visible, so this route returns 202 locally too. It does not post anywhere.
export default defineChannel({
  routes: [
    POST("/ask", {
      description: "Start or continue a local study turn. Does not publish.",
      bodySchema: z.object({
        message: z.string().min(1).max(4000),
        token: z.string().min(1).max(200).optional(),
      }),
      handler: async (_request, { send, waitUntil, body }) => {
        waitUntil(
          send(body.message, {
            continuationToken: body.token,
            title: "study",
          }),
        );
        return new Response(null, { status: 202 });
      },
    }),
  ],
  events: {
    async "turn.completed"(event, _channel, ctx) {
      if (ctx.session.purpose === "eval") return;
      const result = event.data.result;
      await ctx.host.kv.put(`study:channel:${ctx.session.id}`, {
        at: new Date().toISOString(),
        chars: typeof result === "string" ? result.length : 0,
      });
    },
  },
});
