/**
 * The one server-side Claude route (server only). The browser posts to /api/ai/ask; the key lives
 * in the server's environment (ANTHROPIC_API_KEY) and never reaches the client.
 *
 * - Model: Haiku by default (cheap, fast). Set AI_MODEL=claude-sonnet-5-5 to switch, no code change.
 * - No key → 503, so the app shows its labelled fallback instead of breaking on stage.
 * - Abuse guard: 30 calls / 10 min per IP and AI_DAILY_LIMIT calls per day (default 300).
 *
 * To add a feature-specific endpoint, add a function to ROUTES (e.g. "/api/ai/sort") that builds
 * its own system prompt and calls `ask()`. Keep prompts here, never in the browser.
 */
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = () => process.env["AI_MODEL"]?.trim() || "claude-haiku-5-5";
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

/** One short Claude call. Returns plain text. */
export async function ask(system: string, prompt: string, maxTokens = 800): Promise<string> {
  const model = MODEL();
  const res = await api().beta.messages.create({
    model,
    max_tokens: maxTokens,
    ...tuning(model),
    output_config: { effort: "low" },
    system: [{ type: "text", text: system, cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: prompt }],
  });
  return res.content
    .map((b) => (b.type === "text" ? b.text : ""))
    .join("")
    .trim();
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

const ROUTES: Record<string, (req: Request) => Promise<Response>> = {
  "/api/ai/ask": askRoute,
};

export async function handleAi(req: Request): Promise<Response | null> {
  const { pathname } = new URL(req.url);
  if (pathname === "/api/ai/status")
    return json({ ai: !!process.env["ANTHROPIC_API_KEY"], model: MODEL() });
  const route = ROUTES[pathname];
  if (!route) return null;
  if (req.method !== "POST") return json({ error: "POST only" }, 405);
  if (!process.env["ANTHROPIC_API_KEY"]) return json({ error: "AI is not configured" }, 503);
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
