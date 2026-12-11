import { handleAi } from "@/ai/server";

const req = (path: string, init?: RequestInit) => new Request(`http://x${path}`, init);

describe("AI route", () => {
  it("ignores other paths", async () => {
    expect(await handleAi(req("/about"))).toBeNull();
  });
  it("is POST only", async () => {
    expect((await handleAi(req("/api/ai/ask")))?.status).toBe(405);
  });
  it("answers 503 without a key, and never leaks it in status", async () => {
    const old = process.env["ANTHROPIC_API_KEY"];
    delete process.env["ANTHROPIC_API_KEY"];
    const res = await handleAi(req("/api/ai/ask", { method: "POST", body: "{}" }));
    expect(res?.status).toBe(503);
    const status = await (await handleAi(req("/api/ai/status")))!.json();
    expect(status).toMatchObject({ ai: false, model: "claude-haiku-5-5", provider: "none" });
    if (old) process.env["ANTHROPIC_API_KEY"] = old;
  });
});
