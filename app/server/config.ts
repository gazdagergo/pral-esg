/**
 * Which model answers, decided from the environment only (pure, tested). The company brings its
 * own model: Claude (key), any OpenAI-compatible service (Mistral EU, OpenAI, ...) or a local
 * Ollama (address). With nothing set there is no AI and the app works by hand.
 *
 * AI_PROVIDER   anthropic | openai | none (empty = decided from what is set)
 * AI_MODEL      model name (a default exists per provider)
 * AI_BASE_URL   address of the OpenAI-compatible service, e.g. https://api.mistral.ai/v1
 * AI_API_KEY    key of that service (or of Claude); ANTHROPIC_API_KEY also works for Claude
 * AI_DAILY_LIMIT  calls per day, default 300
 */
export type Provider = "anthropic" | "openai" | "none";
export type Env = Record<string, string | undefined>;

const clean = (v: string | undefined) => v?.trim() || undefined;

export function baseUrl(env: Env): string | undefined {
  return clean(env["AI_BASE_URL"])?.replace(/\/+$/, "");
}

export function apiKey(env: Env, provider: Provider): string | undefined {
  if (provider === "anthropic") return clean(env["ANTHROPIC_API_KEY"]) ?? clean(env["AI_API_KEY"]);
  return clean(env["AI_API_KEY"]);
}

export function provider(env: Env): Provider {
  const p = clean(env["AI_PROVIDER"])?.toLowerCase();
  if (p === "anthropic" || p === "openai" || p === "none") return p;
  if (clean(env["ANTHROPIC_API_KEY"])) return "anthropic";
  if (baseUrl(env)) return "openai";
  if (clean(env["AI_API_KEY"])?.startsWith("sk-ant-")) return "anthropic";
  return "none";
}

/** True when the chosen provider has what it needs to be called. */
export function configured(env: Env): boolean {
  const p = provider(env);
  if (p === "anthropic") return !!apiKey(env, p);
  // An OpenAI-compatible service needs an address; the key is optional (local Ollama has none).
  if (p === "openai") return !!baseUrl(env);
  return false;
}

export function model(env: Env): string {
  return (
    clean(env["AI_MODEL"]) ?? (provider(env) === "openai" ? "llama3.2-vision" : "claude-haiku-5-5")
  );
}

export function dailyLimit(env: Env): number {
  const n = Number(env["AI_DAILY_LIMIT"]);
  return Number.isFinite(n) && n > 0 ? n : 300;
}
