import { isLocalUrl, parseOcrItems, pickLiters, splitDataUrl } from "./logic";

describe("parseOcrItems", () => {
  it("reads a fenced JSON array", () => {
    const t = 'Itt:\n```json\n[{"liter": 41.5, "termek": "Gázolaj", "datum": "2025-08-03"}]\n```';
    expect(parseOcrItems(t)).toEqual([{ liter: 41.5, termek: "Gázolaj", datum: "2025-08-03" }]);
  });
  it("accepts a comma decimal in a string and drops bad lines", () => {
    const t = '[{"liter":"12,5","termek":"Diesel"},{"liter":"x"},{"liter":-3},7]';
    expect(parseOcrItems(t)).toEqual([{ liter: 12.5, termek: "Diesel", datum: "" }]);
  });
  it("returns null for prose, broken JSON or an empty array", () => {
    expect(parseOcrItems("nem látok semmit")).toBeNull();
    expect(parseOcrItems("[{oops")).toBeNull();
    expect(parseOcrItems("[]")).toBeNull();
  });
});

describe("pickLiters", () => {
  const it1 = { liter: 40, termek: "Gázolaj", datum: "" };
  const it2 = { liter: 10, termek: "AdBlue", datum: "" };
  const it3 = { liter: 20.25, termek: "Diesel", datum: "" };
  it("sums diesel and skips non-fuel lines", () => {
    expect(pickLiters([it1, it2, it3])).toBe(60.25);
  });
  it("falls back to fuel-like lines when no diesel is named", () => {
    expect(pickLiters([{ liter: 30, termek: "95-ös benzin", datum: "" }, it2])).toBe(30);
  });
  it("returns null when only non-fuel lines exist", () => {
    expect(pickLiters([it2])).toBeNull();
    expect(pickLiters([])).toBeNull();
  });
});

describe("splitDataUrl and isLocalUrl", () => {
  it("accepts images only", () => {
    expect(splitDataUrl("data:image/jpeg;base64,AAAA")).toEqual({
      mediaType: "image/jpeg",
      data: "AAAA",
    });
    expect(splitDataUrl("data:text/html;base64,AAAA")).toBeNull();
    expect(splitDataUrl("https://x/y.jpg")).toBeNull();
  });
  it("tells local model addresses apart", () => {
    expect(isLocalUrl("http://ollama:11434/v1")).toBe(true);
    expect(isLocalUrl("http://localhost:11434/v1")).toBe(true);
    expect(isLocalUrl("https://api.openai.com/v1")).toBe(false);
    expect(isLocalUrl(undefined)).toBe(false);
    expect(isLocalUrl("nonsense")).toBe(false);
  });
});
