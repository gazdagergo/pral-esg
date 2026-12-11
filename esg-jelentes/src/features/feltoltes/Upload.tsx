import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { readLocal, writeLocal } from "@/lib/store";
import mezok from "../shared/data/mezok.json";
import { KEY_ANSWERS, KEY_CEG, KEY_INPUTS, KEY_OVERRIDES, type InputFile } from "../shared/types";
import { KEY_OCR } from "../ocr/store";
import type { ReadFile } from "../shared/convert";
import { companyOf } from "../folyamat";
import { filesFromDrop, filesFromInput, type PickedFile } from "./dnd";
import { getAiStatus, type AiStatus } from "../ocr/client";
import { readWithAi } from "./ai";
import {
  PICKABLE,
  cegFromFolder,
  fileState,
  fixOf,
  isFailed,
  isSupported,
  needsAi,
  needsScanAi,
  stripRoot,
  summarize,
  unknownFiles,
  withKind,
} from "./logic";
import { makeThumb, renderScanPage, setPreviews } from "./previews";
import { useS } from "./strings";

type Done = { files: InputFile[]; ceg: string };

export function Upload() {
  const s = useS();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const [error, setError] = useState<string>("");
  const [ai, setAi] = useState<AiStatus | null>(null);
  const [aiPhase, setAiPhase] = useState<"ask" | "busy" | "done" | "no">("ask");
  const [aiRead, setAiRead] = useState({ ok: 0, total: 0 });

  useEffect(() => {
    void getAiStatus().then((st) => setAi(st?.ai ? st : null));
  }, []);
  const aiTargets = useMemo(
    () => (done ? done.files.filter((f) => needsAi(f) || needsScanAi(f)).map((f) => f.path) : []),
    [done],
  );

  function changeKind(path: string, kind: InputFile["kind"]) {
    if (!done) return;
    const files = done.files.map((f) => (f.path === path ? withKind(f, kind) : f));
    writeLocal(KEY_INPUTS, files);
    setDone({ ...done, files });
  }

  async function runAi() {
    if (!done) return;
    setAiPhase("busy");
    const files = await readWithAi(done.files, aiTargets);
    const ok = aiTargets.filter((p) => {
      const f = files.find((x) => x.path === p)!;
      return !needsAi(f) && !needsScanAi(f);
    }).length;
    writeLocal(KEY_INPUTS, files);
    setAiRead({ ok, total: aiTargets.length });
    setDone({ ...done, files });
    setAiPhase("done");
  }

  async function handle(picked: PickedFile[]) {
    setError("");
    const usable = picked
      .map((p) => ({ ...p, ...stripRoot(p.path) }))
      .filter((p) => isSupported(p.inner));
    if (usable.length === 0) {
      setDone(null);
      setError(s("empty"));
      return;
    }
    const { toInputFile } = await import("../shared/convert");
    const files: InputFile[] = [];
    // Pictures for the question cards and the model: images as they are, scanned PDFs rendered.
    const pics: { path: string; file: File }[] = [];
    setProgress({ done: 0, total: usable.length });
    for (const p of usable) {
      const file: ReadFile & { preview?: string } = await toInputFile(
        p.inner,
        new Uint8Array(await p.file.arrayBuffer()),
      );
      let pic: File | undefined = file.isImage ? p.file : undefined;
      if (file.read === "scan") {
        pic = await renderScanPage(new Uint8Array(await p.file.arrayBuffer()), p.file.name);
      }
      if (pic) {
        pics.push({ path: p.inner, file: pic });
        // Small thumbnail for the check page (not the image bytes).
        const thumb = await makeThumb(pic);
        if (thumb) file.preview = thumb;
      }
      files.push(file);
      setProgress({ done: files.length, total: usable.length });
    }
    setProgress(null);
    setPreviews(pics);

    const ceg = cegFromFolder(usable[0]?.root ?? "") || companyOf(files).ceg;
    // A new folder starts a new session: old answers and corrections belong to the old one.
    writeLocal(KEY_INPUTS, files);
    writeLocal(KEY_ANSWERS, {});
    writeLocal(KEY_OVERRIDES, {});
    // Scan readings and accepted warnings are keyed by file path, which repeats across companies.
    writeLocal(KEY_OCR, {});
    writeLocal("esg.pult.ack", []);
    writeLocal(KEY_CEG, ceg);
    if (readLocal<InputFile[] | null>(KEY_INPUTS, null)?.length !== files.length) {
      setError(s("saveFail"));
      setDone(null);
      return;
    }
    setDone({ files, ceg });
  }

  function changeCeg(ceg: string) {
    setDone((d) => (d ? { ...d, ceg } : d));
    writeLocal(KEY_CEG, ceg);
  }

  const busy = progress !== null;
  const summary = done ? summarize(done.files) : null;

  return (
    <div>
      <p className="max-w-xl text-lg text-muted-foreground">{s("lead")}</p>

      {!done && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setOver(false);
            void filesFromDrop(e.dataTransfer).then(handle);
          }}
          className={`mt-6 flex min-h-56 flex-col items-center justify-center gap-3 border-2 border-dashed p-6 text-center ${
            over ? "border-signal bg-signal-soft" : "border-foreground/40"
          }`}
        >
          {busy ? (
            <p role="status" className="num text-lg font-medium">
              {s("reading", { done: progress.done, total: progress.total })}
            </p>
          ) : (
            <>
              <p className="text-xl font-bold">{s("drop")}</p>
              <p className="text-sm text-muted-foreground">{s("or")}</p>
              <Button size="lg" onClick={() => inputRef.current?.click()}>
                {s("pick")}
              </Button>
            </>
          )}
          <input
            ref={inputRef}
            type="file"
            className="hidden"
            // @ts-expect-error webkitdirectory is not in the React types
            webkitdirectory=""
            multiple
            onChange={(e) => {
              if (e.target.files) void handle(filesFromInput(e.target.files));
              e.target.value = "";
            }}
          />
        </div>
      )}

      <p className="mt-4 text-sm font-medium">{s("privacy")}</p>
      {error && (
        <p role="alert" className="mt-4 border-l-4 border-lampa-piros pl-3">
          {error}
        </p>
      )}

      {done && summary && (
        <div className="mt-8">
          <h2 className="text-xl font-extrabold">{s("found")}</h2>
          <ul className="mt-3 divide-y border-y">
            {summary.kinds.map(({ kind, count }) => (
              <li key={kind} className="flex justify-between py-2">
                <span>{s(`kind.${kind}` as "kind.villamos")}</span>
                <span className="num font-medium">{count}</span>
              </li>
            ))}
            {summary.images > 0 && (
              <li className="flex justify-between py-2">
                <span>{s("scans")}</span>
                <span className="num font-medium">{summary.images}</span>
              </li>
            )}
            {summary.unknown > 0 && (
              <li className="flex justify-between py-2 text-muted-foreground">
                <span>{s("unknown")}</span>
                <span className="num">{summary.unknown}</span>
              </li>
            )}
          </ul>

          {summary.failed > 0 && (
            <div className="mt-6 max-w-xl border-l-4 border-lampa-sarga pl-3">
              <h3 className="font-bold">{s("failedTitle", { n: summary.failed })}</h3>
              <p className="text-sm text-muted-foreground">{s("failedHint")}</p>
              <ul className="mt-2 space-y-2">
                {done.files.filter(isFailed).map((f) => (
                  <li key={f.path} className="text-sm">
                    <span className="num break-all font-medium">{f.path}</span>
                    <span className="block text-muted-foreground">{s(`fix.${fixOf(f)}`)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <details className="mt-6 max-w-xl border-t">
            <summary className="min-h-11 cursor-pointer py-3 font-semibold">
              {s("allFiles", { n: done.files.length })}
            </summary>
            <ul className="divide-y border-y">
              {done.files.map((f) => {
                const st = fileState(f);
                const label =
                  st === "scan" && (f as ReadFile).read === "scan"
                    ? "state.scanPdf"
                    : `state.${st}`;
                return (
                  <li key={f.path} className="flex flex-wrap justify-between gap-x-4 py-2 text-sm">
                    <span className="num min-w-0 break-all">{f.path}</span>
                    <span className={st === "ok" ? "text-muted-foreground" : "font-medium"}>
                      {s(label as "state.ok")}
                    </span>
                  </li>
                );
              })}
            </ul>
          </details>

          {unknownFiles(done.files).length > 0 && (
            <div className="mt-6 max-w-xl">
              <h3 className="font-bold">{s("unknownTitle")}</h3>
              <p className="text-sm text-muted-foreground">{s("unknownHint")}</p>
              <ul className="mt-2 divide-y border-y">
                {unknownFiles(done.files).map((f) => (
                  <li key={f.path} className="flex flex-wrap items-center gap-3 py-2">
                    <span className="min-w-0 flex-1 break-all text-sm">{f.path}</span>
                    <select
                      aria-label={f.name}
                      value=""
                      onChange={(e) => changeKind(f.path, e.target.value as InputFile["kind"])}
                      className="min-h-11 border bg-background px-2"
                    >
                      <option value="">{s("kindChoose")}</option>
                      {PICKABLE.map((k) => (
                        <option key={k} value={k}>
                          {s(`kind.${k}` as "kind.villamos")}
                        </option>
                      ))}
                    </select>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {aiTargets.length > 0 && ai && aiPhase !== "done" && (
            <div className="mt-6 max-w-xl border-l-4 border-lampa-sarga pl-3">
              <p className="font-medium">{s("aiTitle", { n: aiTargets.length })}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                {s(ai.local ? "aiConfirmLocal" : "aiConfirmCloud", { provider: ai.model })}
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                <Button disabled={aiPhase === "busy"} onClick={() => void runAi()}>
                  {aiPhase === "busy" ? s("aiBusy") : s("aiGo")}
                </Button>
                {aiPhase !== "busy" && (
                  <Button variant="outline" onClick={() => setAiPhase("no")}>
                    {s("aiNo")}
                  </Button>
                )}
              </div>
            </div>
          )}
          {aiTargets.length > 0 && !ai && (
            <p className="mt-6 max-w-xl border-l-4 border-lampa-sarga pl-3 text-sm">
              {s("aiOff", { n: aiTargets.length })}
            </p>
          )}
          {aiPhase === "done" && (
            <p role="status" className="mt-6 max-w-xl border-l-4 border-lampa-sarga pl-3 text-sm">
              {s("aiDone", { ok: aiRead.ok, total: aiRead.total })}
            </p>
          )}

          <label className="mt-6 block max-w-sm">
            <span className="font-medium">{s("ceg")}</span>
            <select
              value={done.ceg}
              onChange={(e) => changeCeg(e.target.value)}
              className="mt-1 block w-full border bg-background px-3"
            >
              <option value="">{s("cegChoose")}</option>
              {mezok.cegek.map((c) => (
                <option key={c.azonosito} value={c.azonosito}>
                  {c.azonosito} – {c.cegnev}
                </option>
              ))}
            </select>
            <span className="mt-1 block text-sm text-muted-foreground">
              {done.ceg ? s("cegHint") : s("needCeg")}
            </span>
          </label>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button size="lg" disabled={!done.ceg} onClick={() => void navigate({ to: "/pult" })}>
              {s("next")}
            </Button>
            <Button variant="outline" onClick={() => setDone(null)}>
              {s("again")}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
