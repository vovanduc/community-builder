import { defineTool } from "@grok/agent-sdk/tools";
import * as z from "zod/v4";

const Input = z.object({
  op: z.enum(["save", "recall"]),
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+){0,8}$/),
  text: z.string().min(1).max(2000).optional(),
});

type Note = { slug: string; text: string; savedAt: string };

function noteKey(slug: string): string {
  return `note:${slug}`;
}

function isNote(value: unknown): value is Note {
  if (!value || typeof value !== "object") return false;
  const row = value as { slug?: unknown; text?: unknown; savedAt?: unknown };
  return (
    typeof row.slug === "string" &&
    typeof row.text === "string" &&
    typeof row.savedAt === "string"
  );
}

export default defineTool({
  description:
    "Save or recall one study note in host kv. op save stores text under slug. op recall reads it. The same slug overwrites the previous note. Never store secrets.",
  effect: (input) => (input.op === "recall" ? "read" : "idempotent"),
  dryRunResult: (input) => ({
    op: input.op,
    slug: input.slug,
    saved: false,
    dryRun: true,
  }),
  inputSchema: Input,
  async execute(input, ctx) {
    const key = noteKey(input.slug);
    if (input.op === "recall") {
      const value = await ctx.host.kv.get(key);
      if (!isNote(value)) return { op: "recall" as const, slug: input.slug, found: false };
      return { op: "recall" as const, slug: input.slug, found: true, note: value };
    }
    if (!input.text) return { error: "text is required when op is save" };
    const note: Note = {
      slug: input.slug,
      text: input.text,
      savedAt: ctx.now().toISOString(),
    };
    await ctx.host.kv.put(key, note);
    return { op: "save" as const, slug: input.slug, saved: true };
  },
});
