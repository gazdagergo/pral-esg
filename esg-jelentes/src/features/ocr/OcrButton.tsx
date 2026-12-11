import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { getAiStatus, readImage, type AiStatus } from "./client";
import {
  classify,
  confidence,
  lineOk,
  monthGroup,
  num,
  sumAmounts,
  sumByClass,
  totalCheck,
  type OcrLine,
  type OcrPage,
} from "./logic";
import { ocrGroup, saveOcrEntry } from "./store";
import { useS } from "./strings";

type Props = {
  /** The scanned page (the upload's in-memory preview) and its file path. Without the full image the person is asked to upload the folder again. */
  imageUrl: string | undefined;
  file: string;
  /** Called when the person accepts the reading: the diesel litres answer the question. */
  onApprove: (diesel: number) => void;
};

type Phase = "idle" | "confirm" | "busy" | "failed" | "nothing" | "review";

/** A line while it is being edited: the numbers stay text so "12," can be typed. */
type Row = { datum: string; rendszam: string; termek: string; l: string; u: string; o: string };

const toRow = (l: OcrLine): Row => ({
  datum: l.datum,
  rendszam: l.rendszam,
  termek: l.termek,
  l: l.liter === null ? "" : String(l.liter),
  u: l.egysegar === null ? "" : String(l.egysegar),
  o: l.osszeg === null ? "" : String(l.osszeg),
});
const toLine = (r: Row): OcrLine => ({
  datum: r.datum,
  rendszam: r.rendszam,
  termek: r.termek,
  liter: num(r.l),
  egysegar: num(r.u),
  osszeg: num(r.o),
});

const fmt = (n: number) => n.toLocaleString("hu-HU", { maximumFractionDigits: 2 });
const cell = "h-11 w-full min-w-16 rounded-md border border-input bg-transparent px-2 text-base";

/**
 * "Read it from the image": hidden without a model; asks permission before the image leaves.
 * The model reads line by line, the code checks every line, and nothing is saved until the person
 * has seen the result and accepts it.
 */
export function OcrButton({ imageUrl, file, onApprove }: Props) {
  const s = useS();
  const [status, setStatus] = useState<AiStatus | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [rows, setRows] = useState<Row[]>([]);
  const [vegosszeg, setVegosszeg] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    void getAiStatus().then((v) => live && setStatus(v));
    return () => {
      live = false;
    };
  }, []);

  const lines = useMemo(() => rows.map(toLine), [rows]);
  const conf = useMemo(() => confidence(lines), [lines]);
  const sums = useMemo(() => sumByClass(lines), [lines]);

  if (!status?.ai) return null;
  // Only the full-size image in memory is sent; the small stored thumbnail is unreadable for the model.
  if (!imageUrl)
    return (
      <p className="mt-3 text-sm">
        <Link to="/feltoltes" className="inline-block min-h-11 py-2 underline">
          {s("reupload")}
        </Link>
      </p>
    );

  const name = status.local
    ? s("providerLocal")
    : status.provider === "anthropic"
      ? s("providerAnthropic")
      : s("providerOpenai");

  const run = async () => {
    setPhase("busy");
    const page: OcrPage | null = await readImage(imageUrl);
    if (!page) return setPhase("failed");
    setRows(page.lines.map(toRow));
    setVegosszeg(page.vegosszeg);
    setPhase("review");
  };

  const group = monthGroup(file);
  const others = group ? ocrGroup(group, file) : null;
  const total = totalCheck(
    (others?.amount ?? 0) + sumAmounts(lines),
    lines.length + (others?.total ?? 0),
    vegosszeg ?? others?.vegosszeg ?? null,
  );
  const skipped = lines.filter((l) => classify(l.termek) === "nem").length;

  const accept = () => {
    saveOcrEntry(file, {
      diesel: sums.gazolaj,
      petrol: sums.benzin,
      checked: conf.checked,
      total: conf.total,
      amount: Math.round(sumAmounts(lines)),
      vegosszeg,
    });
    setPhase("idle");
    onApprove(sums.gazolaj);
  };

  const edit = (i: number, patch: Partial<Row>) =>
    setRows((prev) => prev.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <div className="mt-3">
      {phase === "idle" && (
        <Button type="button" variant="outline" onClick={() => setPhase("confirm")}>
          {s("read")}
        </Button>
      )}
      {phase === "confirm" && (
        <div role="group" className="space-y-2">
          <p className="text-sm">
            {s(status.local ? "confirmLocal" : "confirmCloud", { provider: name })}
          </p>
          <div className="flex gap-2">
            <Button type="button" onClick={() => void run()}>
              {s("go")}
            </Button>
            <Button type="button" variant="outline" onClick={() => setPhase("idle")}>
              {s("cancel")}
            </Button>
          </div>
        </div>
      )}
      {phase === "busy" && (
        <p role="status" className="text-sm text-muted-foreground">
          {s("reading")}
        </p>
      )}
      {(phase === "failed" || phase === "nothing") && (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-destructive">
            {s(phase === "failed" ? "failed" : "nothing")}
          </p>
          <Button type="button" variant="outline" onClick={() => setPhase("idle")}>
            {s("cancel")}
          </Button>
        </div>
      )}
      {phase === "review" && (
        <div className="space-y-3">
          <p className="text-sm font-medium">{s("marked")}</p>
          <p
            role={conf.level === "biztos" ? "status" : "alert"}
            className={
              conf.level === "biztos"
                ? "text-base font-semibold"
                : "border-l-4 border-lampa-sarga py-1 pl-3 text-base font-semibold"
            }
          >
            {conf.level === "biztos"
              ? s("confSure", { ok: conf.checked, n: conf.total })
              : s("confCheck", {
                  bad: conf.total - conf.checked,
                  ok: conf.checked,
                  n: conf.total,
                  pct: conf.pct,
                })}
          </p>
          {conf.level !== "biztos" && <p className="text-sm">{s("warn")}</p>}

          <div className="max-h-[28rem] overflow-auto">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="text-left text-muted-foreground">
                  <th className="py-1 pr-2 font-medium">{s("colWhen")}</th>
                  <th className="px-1 font-medium">{s("colProduct")}</th>
                  <th className="px-1 font-medium">{s("colLiters")}</th>
                  <th className="px-1 font-medium">{s("colPrice")}</th>
                  <th className="px-1 font-medium">{s("colAmount")}</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const ok = lineOk(lines[i]!);
                  return (
                    <tr key={i} className={ok ? "" : "bg-lampa-sarga/20"}>
                      <td className="py-1 pr-2 align-middle">
                        {r.datum} {r.rendszam}
                      </td>
                      <td className="px-1">
                        <input
                          className={cell}
                          aria-label={s("colProduct")}
                          value={r.termek}
                          onChange={(e) => edit(i, { termek: e.target.value })}
                        />
                      </td>
                      {(["l", "u", "o"] as const).map((k) => (
                        <td key={k} className="px-1">
                          <input
                            inputMode="decimal"
                            className={cell}
                            aria-label={s(
                              k === "l" ? "colLiters" : k === "u" ? "colPrice" : "colAmount",
                            )}
                            value={r[k]}
                            onChange={(e) => edit(i, { [k]: e.target.value })}
                          />
                        </td>
                      ))}
                      <td className="whitespace-nowrap px-1">{ok ? s("rowOk") : s("rowBad")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="space-y-1 text-sm">
            <p className="font-medium">{s("sumDiesel", { n: fmt(sums.gazolaj) })}</p>
            <p className="font-medium">{s("sumPetrol", { n: fmt(sums.benzin) })}</p>
            {sums.egyeb > 0 && <p>{s("sumOther", { n: fmt(sums.egyeb) })}</p>}
            {skipped > 0 && (
              <p className="text-muted-foreground">{s("sumSkipped", { n: skipped })}</p>
            )}
            {total && (
              <p className={total.ok ? "" : "font-medium"}>
                {total.ok
                  ? s("totalOk", { n: fmt(total.expected) })
                  : s("totalBad", { sum: fmt(total.sum), exp: fmt(total.expected) })}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" className="min-h-11" onClick={accept}>
              {s(conf.level === "biztos" ? "accept" : "acceptAnyway", { n: fmt(sums.gazolaj) })}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => setPhase("idle")}
            >
              {s("discard")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
