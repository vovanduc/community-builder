import { defineArtifacts } from "@grok/agent-sdk/artifacts";
import * as z from "zod/v4";

export default defineArtifacts({
  agentTool: true,
  kinds: {
    "study-note": {
      description:
        "A durable takeaway from the community-builder journey: topic, one-sentence takeaway, and the file paths it came from.",
      schema: z.object({
        topic: z.string().min(1).max(120),
        takeaway: z.string().min(1).max(500),
        paths: z.array(z.string().min(1).max(200)).max(8),
      }),
    },
  },
});
