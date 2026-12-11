/**
 * The model routes: /api/ai/status, /ocr, /scan, /extract. Same request and answer shapes as the
 * hackathon version. The key lives in the server's environment and never reaches the browser.
 * No SDK: Claude and OpenAI-compatible services are both plain HTTPS calls.
 */
import { EXTRACT_SYSTEM, extractPrompt, parseExtractReply } from "../src/engine/szamlak/ai";
import {
  OCR_PROMPT,
  OCR_SYSTEM,
  isLocalUrl,
  parseOcrPage,
  splitDataUrl,
} from "../src/engine/ocr/logic";
import { apiKey, baseUrl, configured, dailyLimit, model, provider, type Env } from "./config";

export type Reply = { status: number; body: unknown };
const reply = (body: unknown, status = 200): Reply => ({ status, body });

type Image = { mediaType: string; data: string };

/** One short model call on the configured provider. Returns plain text. */
export async function ask(
  env: Env,
  system: string,
  prompt: string,
  maxTokens = 800,
  image?: Image,
): Promise<string> {
  return provider(env) === "openai"
    ? askOpenAi(env, system, prompt, maxTokens, image)
    : askClaude(env, system, prompt, maxTokens, image);
}

async function askClaude(
  env: Env,
  system: string,
  prompt: string,
  maxTokens: number,
  image?: Image,
): Promise<string> {
  const base = baseUrl(env) ?? "https://api.anthropic.com";
  const content = image
    ? [
        {
          type: "image",
          source: { type: "base64", media_type: image.mediaType, data: image.data },
        },
        { type: "text", text: prompt },
      ]
    : prompt;
  const res = await fetch(`${base}/v1/messages`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey(env, "anthropic") ?? "",
      "anthropic-version": "2023-06-01",
    },
    signal: AbortSignal.timeout(60_000),
    body: JSON.stringify({
      model: model(env),
      // Current Claude models always think first: leave room for it, keep the effort low
      // (copying printed numbers is transcription, not reasoning).
      max_tokens: Math.max(maxTokens, 16000),
      output_config: { effort: "low" },
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
      messages: [{ role: "user", content }],
    }),
  });
  if (!res.ok) throw new HttpError(res.status);
  const data = (await res.json()) as { content?: { type: string; text?: string }[] };
  return (data.content ?? [])
    .map((b) => (b.type === "text" ? (b.text ?? "") : ""))
    .join("")
    .trim();
}

async function askOpenAi(
  env: Env,
  system: string,
  prompt: string,
  maxTokens: number,
  image?: Image,
): Promise<string> {
  const headers: Record<string, string> = { "content-type": "application/json" };
  const key = apiKey(env, "openai");
  if (key) headers["authorization"] = `Bearer ${key}`;
  const userContent = image
    ? [
        { type: "text", text: prompt },
        { type: "image_url", image_url: { url: `data:${image.mediaType};base64,${image.data}` } },
      ]
    : prompt;
  const res = await fetch(`${baseUrl(env)}/chat/completions`, {
    method: "POST",
    headers,
    signal: AbortSignal.timeout(120_000),
    body: JSON.stringify({
      model: model(env),
      max_tokens: maxTokens,
      temperature: 0,
      messages: [
        { role: "system", content: system },
        { role: "user", content: userContent },
      ],
    }),
  });
  if (!res.ok) throw new HttpError(res.status);
  const data = (await res.json()) as { choices?: { message?: { content?: unknown } }[] };
  const text = data.choices?.[0]?.message?.content;
  return typeof text === "string" ? text.trim() : "";
}

class HttpError extends Error {
  readonly status: number;
  constructor(status: number) {
    super(`model HTTP ${status}`);
    this.name = "HttpError";
    this.status = status;
  }
}

// ---------- Abuse guard ----------

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 30;
const hits = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > MAX_PER_WINDOW;
}

let day = "";
let usedToday = 0;
function overDailyLimit(env: Env) {
  const today = new Date().toISOString().slice(0, 10);
  if (today !== day) {
    day = today;
    usedToday = 0;
  }
  if (usedToday >= dailyLimit(env)) return true;
  usedToday++;
  return false;
}

// ---------- Routes ----------

type Body = Record<string, unknown> | null;
const imageOf = (body: Body) =>
  typeof body?.["image"] === "string" ? splitDataUrl(body["image"]) : null;
const IMAGE_ERROR = "Send an image as a data URL (jpeg, png or webp).";

async function ocrRoute(env: Env, body: Body): Promise<Reply> {
  const image = imageOf(body);
  if (!image) return reply({ error: IMAGE_ERROR }, 400);
  if (image.data.length > 8_000_000) return reply({ error: "Image is too large." }, 413);
  return reply(parseOcrPage(await ask(env, OCR_SYSTEM, OCR_PROMPT, 6000, image)));
}

async function scanRoute(env: Env, body: Body): Promise<Reply> {
  const image = imageOf(body);
  if (!image) return reply({ error: IMAGE_ERROR }, 400);
  if (image.data.length > 8_000_000) return reply({ error: "Image is too large." }, 413);
  const text = await ask(env, EXTRACT_SYSTEM, "Read the invoice in the image. JSON:", 300, image);
  return reply(parseExtractReply(text));
}

async function extractRoute(env: Env, body: Body): Promise<Reply> {
  const text = typeof body?.["text"] === "string" ? body["text"].trim() : "";
  if (!text || text.length > 40_000) return reply({ error: "Send the invoice text." }, 400);
  return reply(parseExtractReply(await ask(env, EXTRACT_SYSTEM, extractPrompt(text), 300)));
}

const ROUTES: Record<string, (env: Env, body: Body) => Promise<Reply>> = {
  "/api/ai/ocr": ocrRoute,
  "/api/ai/scan": scanRoute,
  "/api/ai/extract": extractRoute,
};

/** null when the path is not an AI route. `parse` reads the JSON body lazily (only for POST). */
export async function handleAi(
  env: Env,
  method: string,
  pathname: string,
  ip: string,
  parse: () => Promise<Body>,
): Promise<Reply | null> {
  if (pathname === "/api/ai/status")
    return reply({
      ai: configured(env),
      model: model(env),
      provider: provider(env),
      local: provider(env) === "openai" && isLocalUrl(baseUrl(env)),
    });
  const route = ROUTES[pathname];
  if (!route) return null;
  if (method !== "POST") return reply({ error: "POST only" }, 405);
  if (!configured(env)) return reply({ error: "AI is not configured" }, 503);
  if (limited(ip)) return reply({ error: "Too many requests, try again soon." }, 429);
  if (overDailyLimit(env)) return reply({ error: "AI is resting for today" }, 503);
  try {
    return await route(env, await parse());
  } catch (error) {
    if (error instanceof HttpError && error.status === 429) return reply({ error: "AI is busy" }, 429);
    // Only the kind of error: never the request, the key or the model's answer.
    console.error(
      `[ai] ${pathname} ${error instanceof HttpError ? error.message : error instanceof Error ? error.name : typeof error}`,
    );
    return reply({ error: "AI request failed" }, 502);
  }
}
