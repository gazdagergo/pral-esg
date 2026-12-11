import { describe, expect, it } from "vitest";
import { configured, dailyLimit, model, provider } from "./config";

describe("provider choice", () => {
  it("nothing set -> none", () => {
    expect(provider({})).toBe("none");
    expect(configured({})).toBe(false);
  });
  it("Claude key -> anthropic", () => {
    const env = { ANTHROPIC_API_KEY: "sk-ant-x" };
    expect(provider(env)).toBe("anthropic");
    expect(configured(env)).toBe(true);
    expect(model(env)).toBe("claude-opus-5-5");
  });
  it("Claude: an untrusted or unknown model falls back to the default", () => {
    expect(model({ ANTHROPIC_API_KEY: "k", AI_MODEL: "claude-haiku-4-5" })).toBe("claude-opus-5-5");
    expect(model({ ANTHROPIC_API_KEY: "k", AI_MODEL: "claude-sonnet-5-5" })).toBe("claude-sonnet-5-5");
  });
  it("AI_API_KEY with the Claude prefix -> anthropic", () => {
    expect(provider({ AI_API_KEY: "sk-ant-abc" })).toBe("anthropic");
  });
  it("an address -> openai, key optional (Ollama)", () => {
    const env = { AI_BASE_URL: "http://localhost:11434/v1/" };
    expect(provider(env)).toBe("openai");
    expect(configured(env)).toBe(true);
    expect(model(env)).toBe("llama3.2-vision");
  });
  it("Mistral EU", () => {
    const env = { AI_BASE_URL: "https://api.mistral.ai/v1", AI_API_KEY: "k", AI_MODEL: "pixtral" };
    expect(provider(env)).toBe("openai");
    expect(model(env)).toBe("pixtral");
  });
  it("explicit choice wins; none switches everything off", () => {
    expect(provider({ AI_PROVIDER: "NONE", ANTHROPIC_API_KEY: "k" })).toBe("none");
    expect(configured({ AI_PROVIDER: "none", ANTHROPIC_API_KEY: "k" })).toBe(false);
    expect(configured({ AI_PROVIDER: "openai" })).toBe(false);
    expect(configured({ AI_PROVIDER: "anthropic" })).toBe(false);
  });
  it("daily limit", () => {
    expect(dailyLimit({})).toBe(300);
    expect(dailyLimit({ AI_DAILY_LIMIT: "5" })).toBe(5);
    expect(dailyLimit({ AI_DAILY_LIMIT: "abc" })).toBe(300);
  });
});
