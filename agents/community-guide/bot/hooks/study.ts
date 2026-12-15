import { defineHook } from "@grok/agent-sdk/hooks";

// Observe-only marker so a later turn can see that a live turn finished.
// Eval sessions are skipped so a smoke run does not write shared state.
export default defineHook({
  events: {
    async "turn.completed"(_event, ctx) {
      if (ctx.session.purpose === "eval") return;
      await ctx.host.kv.put("study:last-turn", {
        sessionId: ctx.session.id,
        at: new Date().toISOString(),
      });
    },
  },
});
