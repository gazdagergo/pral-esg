import {
  classify,
  confidence,
  isLocalUrl,
  lineOk,
  monthGroup,
  num,
  parseOcrPage,
  splitDataUrl,
  sumAmounts,
  sumByClass,
  totalCheck,
  type OcrLine,
} from "./logic";

const L = (termek: string, liter: number, egysegar: number, osszeg: number): OcrLine => ({
  datum: "2025.08.23.",
  rendszam: "MNT-304",
  termek,
  liter,
  egysegar,
  osszeg,
});

// Lines typed by hand from page 3 of the scanned August statement (company 03).
const PAGE3 = [
  L("Gázolaj", 290.6, 605.9, 176075),
  L("Gázolaj", 318.65, 617.34, 196714),
  L("Gázolaj", 276.69, 629.15, 174080),
  L("Gázolaj", 41.99, 598.17, 25117),
  L("AdBlue", 29.61, 189.0, 5596),
  L("AdBlue", 32.89, 189.0, 6216),
];

describe("parseOcrPage", () => {
  it("reads a fenced page with lines and a total", () => {
    const t =
      'Itt:\n```json\n{"sorok":[{"d":"2025.08.23.","r":"MNT-304","t":"Gázolaj","l":290.6,"u":605.9,"o":176075}],"vegosszeg":17227328}\n```';
    expect(parseOcrPage(t)).toEqual({
      lines: [
        {
          datum: "2025.08.23.",
          rendszam: "MNT-304",
          termek: "Gázolaj",
          liter: 290.6,
          egysegar: 605.9,
          osszeg: 176075,
        },
      ],
      vegosszeg: 17227328,
    });
  });
  it("keeps unreadable values as null and accepts comma decimals", () => {
    const p = parseOcrPage(
      '{"sorok":[{"t":"Gázolaj","l":"12,5","u":null,"o":"1 000"}],"vegosszeg":null}',
    );
    expect(p?.lines[0]).toMatchObject({ liter: 12.5, egysegar: null, osszeg: 1000 });
    expect(p?.vegosszeg).toBeNull();
  });
  it("returns null for prose, broken JSON or no lines", () => {
    expect(parseOcrPage("nem látok semmit")).toBeNull();
    expect(parseOcrPage("{oops")).toBeNull();
    expect(parseOcrPage('{"sorok":[],"vegosszeg":null}')).toBeNull();
  });
});

describe("num", () => {
  it("parses numbers and number-like text only", () => {
    expect(num("1 234,5")).toBe(1234.5);
    expect(num(7)).toBe(7);
    expect(num("")).toBeNull();
    expect(num("x")).toBeNull();
    expect(num(null)).toBeNull();
  });
});

describe("lineOk and confidence", () => {
  it("accepts the sample lines within the rounding slack", () => {
    expect(PAGE3.every(lineOk)).toBe(true);
    expect(confidence(PAGE3)).toMatchObject({ checked: 6, total: 6, pct: 100, level: "biztos" });
  });
  it("flags a misread line and a line with a missing number", () => {
    const bad = L("Gázolaj", 318.65, 617.34, 196741); // two digits swapped
    const missing = { ...L("Gázolaj", 10, 600, 6000), egysegar: null };
    expect(lineOk(bad)).toBe(false);
    expect(lineOk(missing)).toBe(false);
    const c = confidence([...PAGE3, bad]);
    expect(c).toMatchObject({ checked: 6, total: 7, pct: 85, level: "atnezni" });
  });
  it("trusts nothing when there are no lines", () => {
    expect(confidence([])).toMatchObject({ total: 0, level: "atnezni" });
  });
});

describe("classify and sumByClass", () => {
  it("sorts products", () => {
    expect(classify("Gázolaj")).toBe("gazolaj");
    expect(classify("Diesel")).toBe("gazolaj");
    expect(classify("95-ös benzin")).toBe("benzin");
    expect(classify("AdBlue")).toBe("nem");
    expect(classify("Autómosás")).toBe("nem");
    expect(classify("LPG")).toBe("egyeb");
  });
  it("adds litres per class and leaves AdBlue out of the fuel", () => {
    const s = sumByClass([...PAGE3, L("95-ös benzin", 40.5, 600, 24300)]);
    expect(s.gazolaj).toBe(927.93);
    expect(s.benzin).toBe(40.5);
    expect(s.nem).toBe(62.5);
    expect(s.egyeb).toBe(0);
  });
});

describe("totalCheck", () => {
  it("compares the line amounts with the printed total", () => {
    const amount = sumAmounts(PAGE3);
    expect(amount).toBe(583798);
    expect(totalCheck(amount, 6, 583798)).toMatchObject({ ok: true, diff: 0 });
    expect(totalCheck(amount, 6, 583900)).toMatchObject({ ok: false, diff: -102 });
    expect(totalCheck(amount, 6, null)).toBeNull();
  });
});

describe("monthGroup", () => {
  it("matches the invoice part's month key", () => {
    expect(monthGroup("x/2025-08_uzemanyagkartya_kivonat_SZKENNELT_3.oldal.jpg")).toBe("m8");
    expect(monthGroup("kivonat.jpg")).toBeNull();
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
