import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";
import {
  findJourneyRoot,
  readFeatureStatus,
  readJourneyFile,
  searchJourney,
} from "../lib/journey.js";

export default defineTool({
  description:
    "Read the community-builder journey. No arguments: feature status. path: one relative .md or .json file. query: search text. Use this before answering about progress, features, or evidence.",
  effect: "read",
  inputSchema: z.object({
    path: z.string().min(1).max(200).optional(),
    query: z.string().min(2).max(80).optional(),
  }),
  async execute({ path, query }) {
    if (path && query) return { error: "pass path or query, not both" };
    const root = await findJourneyRoot();
    if (!root) {
      return {
        error: "journey root not found",
        hint: "Set COMMUNITY_BUILDER_ROOT to the checkout that contains feature_list.json.",
      };
    }
    if (path) return readJourneyFile(root, path);
    if (query) return searchJourney(root, query);
    return readFeatureStatus(root);
  },
});
