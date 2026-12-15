import { defineReminder } from "@grok/agent-sdk/reminders";

// Named handler. Nothing creates it until host code passes this export to
// reminders.create. Prompt reminders from reminders_create do not use this file.
export default defineReminder({
  async run({ args, followup }) {
    const rel = typeof args.path === "string" ? args.path : "progress.md";
    await followup({
      message: `Read ${rel} with read_journey and say what changed. Do not publish.`,
    });
    return { action: "delivered" };
  },
});
