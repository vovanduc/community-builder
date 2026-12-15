import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  name: "Community Guide",
  description:
    "Studies the community-builder journey and explains how this Agent SDK project is built. It does not publish.",
  model: {
    id: "grok-4.7",
    params: [
      { id: "reasoning_effort", value: "high" },
      { id: "fast", value: "true" },
    ],
  },
  // Chat is untrusted. No shell: with shell, file tools can read host credentials.
  // No edit or delete: this guide plans work, it does not change the repo.
  local: { sandbox: true },
  tools: [
    "read",
    "grep",
    "glob",
    "ls",
    "task",
    "webSearch",
    "webFetch",
    "updateTodos",
    "readTodos",
  ],
  builtinTools: { reminders: true },
});
