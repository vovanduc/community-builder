import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const START = path.dirname(fileURLToPath(import.meta.url));
const TEXT_EXT = new Set([".md", ".json"]);
const SKIP_DIRS = new Set([
  "node_modules",
  ".git",
  ".agent-serve",
  "dist",
  "coverage",
]);

export type JourneyFeature = {
  id: string;
  name: string;
  status: string;
};

export type JourneyHit = {
  path: string;
  line: number;
  text: string;
};

async function isJourney(dir: string): Promise<boolean> {
  try {
    await stat(path.join(dir, "feature_list.json"));
    await stat(path.join(dir, "progress.md"));
    await stat(path.join(dir, "knowledge", "index.md"));
    return true;
  } catch {
    return false;
  }
}

/** Parent checkout that holds feature_list.json, or COMMUNITY_BUILDER_ROOT. */
export async function findJourneyRoot(): Promise<string | null> {
  const fromEnv = process.env.COMMUNITY_BUILDER_ROOT;
  if (fromEnv && (await isJourney(fromEnv))) return path.resolve(fromEnv);

  let dir = START;
  for (let i = 0; i < 8; i += 1) {
    if (await isJourney(dir)) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

/** Relative path that stays inside root and is markdown or JSON. */
export function resolveJourneyFile(root: string, rel: string): string | null {
  if (rel.includes("\0") || path.isAbsolute(rel)) return null;
  const normalized = path.normalize(rel);
  if (normalized.startsWith("..")) return null;
  const abs = path.resolve(root, normalized);
  const back = path.relative(root, abs);
  if (back.startsWith("..") || path.isAbsolute(back)) return null;
  if (!TEXT_EXT.has(path.extname(abs))) return null;
  if (back.split(path.sep).some((part) => SKIP_DIRS.has(part))) return null;
  return abs;
}

export async function readJourneyFile(
  root: string,
  rel: string,
): Promise<{ path: string; text: string; truncated: boolean } | { error: string }> {
  const abs = resolveJourneyFile(root, rel);
  if (!abs) {
    return { error: "path must be a relative .md or .json file inside the journey" };
  }
  let info;
  try {
    info = await stat(abs);
  } catch {
    return { error: "file not found" };
  }
  if (!info.isFile()) return { error: "path is not a file" };
  if (info.size > 200_000) return { error: "file is too large" };
  const raw = await readFile(abs, "utf8");
  const limit = 12_000;
  return {
    path: path.relative(root, abs),
    text: raw.slice(0, limit),
    truncated: raw.length > limit,
  };
}

export async function readFeatureStatus(root: string): Promise<
  | { root: string; inProgress: string[]; features: JourneyFeature[] }
  | { error: string }
> {
  let raw: string;
  try {
    raw = await readFile(path.join(root, "feature_list.json"), "utf8");
  } catch {
    return { error: "feature_list.json is missing" };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { error: "feature_list.json is not valid JSON" };
  }
  const featuresRaw =
    parsed && typeof parsed === "object" && "features" in parsed
      ? (parsed as { features: unknown }).features
      : null;
  if (!Array.isArray(featuresRaw)) return { error: "feature_list.json has no features array" };

  const features: JourneyFeature[] = [];
  for (const item of featuresRaw) {
    if (!item || typeof item !== "object") continue;
    const row = item as { id?: unknown; name?: unknown; status?: unknown };
    if (typeof row.id !== "string" || typeof row.status !== "string") continue;
    features.push({
      id: row.id,
      name: typeof row.name === "string" ? row.name : row.id,
      status: row.status,
    });
  }
  return {
    root,
    inProgress: features.filter((f) => f.status === "in-progress").map((f) => f.id),
    features,
  };
}

export async function searchJourney(
  root: string,
  query: string,
): Promise<{ query: string; hits: JourneyHit[]; truncated: boolean }> {
  const needle = query.toLowerCase();
  const hits: JourneyHit[] = [];
  let truncated = false;
  let seen = 0;

  async function walk(dir: string): Promise<void> {
    if (hits.length >= 12 || seen >= 500) {
      truncated = true;
      return;
    }
    const entries = await readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      if (hits.length >= 12 || seen >= 500) {
        truncated = true;
        return;
      }
      if (entry.name.startsWith(".")) continue;
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (SKIP_DIRS.has(entry.name)) continue;
        await walk(abs);
        continue;
      }
      if (!entry.isFile() || !TEXT_EXT.has(path.extname(entry.name))) continue;
      seen += 1;
      let raw: string;
      try {
        const info = await stat(abs);
        if (info.size > 200_000) continue;
        raw = await readFile(abs, "utf8");
      } catch {
        continue;
      }
      const lines = raw.split("\n");
      for (let i = 0; i < lines.length; i += 1) {
        if (!lines[i].toLowerCase().includes(needle)) continue;
        hits.push({
          path: path.relative(root, abs),
          line: i + 1,
          text: lines[i].trim().slice(0, 200),
        });
        if (hits.length >= 12) {
          truncated = true;
          return;
        }
      }
    }
  }

  await walk(root);
  return { query, hits, truncated };
}
