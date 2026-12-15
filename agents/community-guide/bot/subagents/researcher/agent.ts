import { defineAgent } from "@grok/agent-sdk";

export default defineAgent({
  description:
    "Reads several community-builder files and returns facts with paths. Use when one read_journey call is not enough. Does not draft public posts.",
});
