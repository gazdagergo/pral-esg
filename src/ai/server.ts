/**
 * The server-side model routes (server only): /api/ai/ask, /api/ai/ocr and /api/ai/extract. The key lives in the
 * server's environment and never reaches the client. The model is swappable, see `provider()`.
 *
 * - Model: Haiku by default (cheap, fast). Set AI_MODEL=claude-sonnet-5-5 to switch, no code change.
 * - No key → 503, so the app shows its labelled fallback instead of breaking on stage.
 * - Abuse guard: 30 calls / 10 min per IP and AI_DAILY_LIMIT calls per day (default 300).
 *
 * To add a feature-specific endpoint, add a function to ROUTES (e.g. "/api/ai/sort") that builds
 * its own system prompt and calls `ask()`. Keep prompts here, never in the browser.
 */
import Anthropic from "@anthropic-ai/sdk";
import { EXTRACT_SYSTEM, extractPrompt, parseExtractReply } from "@/features/szamlak/ai";
import {
  OCR_PROMPT,
  OCR_SYSTEM,
  isLocalUrl,
  parseOcrPage,
  splitDataUrl,
} from "@/features/ocr/logic";

/**
 * Which model answers (set in .env, no code change):
 * - AI_PROVIDER=anthropic: Claude in the cloud (needs ANTHROPIC_API_KEY).
 * - AI_PROVIDER=openai: any OpenAI-compatible server, e.g. local Ollama (needs AI_BASE_URL;
 *   AI_API_KEY only if that server wants one).
 * - AI_PROVIDER=none: no model; the app falls back to typing by hand.
 * Unset: anthropic when a key exists, otherwise none.
 */
export type Provider = "anthropic" | "openai" | "none";
export function provider(): Provider {
  const p = process.env["AI_PROVIDER"]?.trim().toLowerCase();
  if (p === "anthropic" || p === "openai" || p === "none") return p;
  return process.env["ANTHROPIC_API_KEY"] ? "anthropic" : "none";
}
const baseUrl = () => process.env["AI_BASE_URL"]?.trim().replace(/\/+$/, "") || undefined;
export function configured(): boolean {
  const p = provider();
  if (p === "anthropic") return !!process.env["ANTHROPIC_API_KEY"];
  if (p === "openai") return !!baseUrl();
  return false;
}

export const MODEL = () =>
  process.env["AI_MODEL"]?.trim() ||
  (provider() === "openai" ? "llama3.2-vision" : "claude-haiku-5-5");
const tuning = (model: string) =>
  model.startsWith("claude-haiku")
    ? { thinking: { type: "disabled" as const } }
    : { betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" as const };

let client: Anthropic | null = null;
const api = () => (client ??= new Anthropic({ maxRetries: 1, timeout: 30_000 }));

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });

// ---------- Abuse guard: the demo URL is public, the key is ours ----------

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 30;
const hits = new Map<string, number[]>();
function limited(req: Request) {
  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for") ?? "local";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

let day = "";
let usedToday = 0;
function overDailyLimit() {
  const limit = Number(process.env["AI_DAILY_LIMIT"]) || 300;
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    usedToday = 0;
  }
  if (usedToday >= limit) return true;
  usedToday++;
  return false;
}

// ---------- The call ----------

type Image = { mediaType: string; data: string };

/** One short model call (the configured provider). Returns plain text. */
export async function ask(
  system: string,
  prompt: string,
  maxTokens = 800,
  image?: Image,
): Promise<string> {
  if (provider() === "openai") return askOpenAi(system, prompt, maxTokens, image);
  const model = MODEL();
  const content = image
    ? [
        {
          type: "image" as const,
          source: {
            type: "base64" as const,
            media_type: image.mediaType as "image/jpeg" | "image/png" | "image/webp" | "image/gif",
            data: image.data,
          },
        },
        { type: "text" as const, text: prompt },
      ]
    : prompt;
  const res = await api().beta.messages.create({
    model,
    max_tokens: maxTokens,
    ...tuning(model),
    output_config: { effort: "low" },
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content }],
  });
  return res.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("")
    .trim();
}

/** OpenAI-compatible chat completion (e.g. Ollama at AI_BASE_URL). */
async function askOpenAi(
  system: string,
  prompt: string,
  maxTokens: number,
  image?: Image,
): Promise<string> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const key = process.env["AI_API_KEY"]?.trim();
  if (key) headers["authorization"] = `Bearer ${key}`;
  const userContent = image
    ? [
        { type: "text", text: prompt },
        { type: "image_url", image_url: { url: `data:${image.mediaType};base64,${image.data}` } },
      ]
    : prompt;
  const res = await fetch(`${baseUrl()}/chat/completions`, {
    method: "POST",
    headers,
    signal: AbortSignal.timeout(120_000),
    body: JSON.stringify({
      model: MODEL(),
      max_tokens: maxTokens,
      temperature: 0,
      messages: [
        { role: "system", content: system },
        { role: "user", content: userContent },
      ],
    }),
  });
  if (!res.ok) throw new Error(`openai-compatible HTTP ${res.status}`);
  const data = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
  const text = data.choices?.[0]?.message?.content;
  return typeof text === "string" ? text.trim() : "";
}

// The demo's default system prompt. Replace it with the hackathon idea's own.
const ASK_SYSTEM = `You are the helper inside a small hackathon demo app.
Answer in the language of the question (Hungarian or English), in at most 5 short sentences.
Plain text, no markdown. Never invent facts, prices or names; say what you would need instead.`;

async function askRoute(req: Request) {
  const body = (await req.json().catch(() => null)) as { prompt?: unknown } | null;
  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt || prompt.length > 2000)
    return json({ error: "Send a prompt (max 2000 chars)." }, 400);
  return json({ text: await ask(ASK_SYSTEM, prompt) });
}

/** One scanned statement page in, `{ sorok, vegosszeg }` out (or null when unreadable). */
async function ocrRoute(req: Request) {
  const body = (await req.json().catch(() => null)) as { image?: unknown } | null;
  const image = typeof body?.image === "string" ? splitDataUrl(body.image) : null;
  if (!image) return json({ error: "Send an image as a data URL (jpeg, png or webp)." }, 400);
  if (image.data.length > 8_000_000) return json({ error: "Image is too large." }, 413);
  const text = await ask(OCR_SYSTEM, OCR_PROMPT, 6000, image);
  return json(parseOcrPage(text));
}

/** The text of one invoice in, the model's JSON reading out (the browser's code checks it). */
async function extractRoute(req: Request) {
  const body = (await req.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text || text.length > 40_000) return json({ error: "Send the invoice text." }, 400);
  const reply = await ask(EXTRACT_SYSTEM, extractPrompt(text), 300);
  return json(parseExtractReply(reply));
}

/** One scanned invoice image in (any utility kind), the model's JSON reading out; the browser checks it. */
async function scanRoute(req: Request) {
  const body = (await req.json().catch(() => null)) as { image?: unknown } | null;
  const image = typeof body?.image === "string" ? splitDataUrl(body.image) : null;
  if (!image) return json({ error: "Send an image as a data URL (jpeg, png or webp)." }, 400);
  if (image.data.length > 8_000_000) return json({ error: "Image is too large." }, 413);
  const reply = await ask(EXTRACT_SYSTEM, "Read the invoice in the image. JSON:", 300, image);
  return json(parseExtractReply(reply));
}

const ROUTES: Record<string, (req: Request) => Promise<Response>> = {
  "/api/ai/ask": askRoute,
  "/api/ai/ocr": ocrRoute,
  "/api/ai/extract": extractRoute,
  "/api/ai/scan": scanRoute,
};

export async function handleAi(req: Request): Promise<Response | null> {
  const { pathname } = new URL(req.url);
  if (pathname === "/api/ai/status")
    return json({
      ai: configured(),
      model: MODEL(),
      provider: provider(),
      local: provider() === "openai" && isLocalUrl(baseUrl()),
    });
  const route = ROUTES[pathname];
  if (!route) return null;
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!configured()) return json({ error: "AI is not configured" }, 503);
  if (limited(req)) return json({ error: "Too many requests, try again soon." }, 429);
  if (overDailyLimit()) return json({ error: "AI is resting for today" }, 503);
  try {
    return await route(req);
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return json({ error: "AI is busy" }, 429);
    // Only the kind of error: never the request, the key or the model's answer.
    const what = error instanceof Error ? error.name : typeof error;
    console.error(`[ai] ${pathname} ${what}`);
    return json({ error: "AI request failed" }, 502);
  }
}
