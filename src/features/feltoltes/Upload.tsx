import { useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { readLocal, writeLocal } from "@/lib/store";
import mezok from "../shared/data/mezok.json";
import { KEY_ANSWERS, KEY_CEG, KEY_INPUTS, KEY_OVERRIDES, type InputFile } from "../shared/types";
import { KEY_OCR } from "../ocr/store";
import { companyOf } from "../folyamat";
import { filesFromDrop, filesFromInput, type PickedFile } from "./dnd";
import { cegFromFolder, isSupported, stripRoot, summarize } from "./logic";
import { makeThumb, setPreviews } from "./previews";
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
    setProgress({ done: 0, total: usable.length });
    for (const p of usable) {
      const file: InputFile & { preview?: string } = await toInputFile(
        p.inner,
        new Uint8Array(await p.file.arrayBuffer()),
      );
      // Small thumbnail for the check page (not the image bytes).
      if (file.isImage) {
        const thumb = await makeThumb(p.file);
        if (thumb) file.preview = thumb;
      }
      files.push(file);
      setProgress({ done: files.length, total: usable.length });
    }
    setProgress(null);
    setPreviews(
      usable.filter((_, i) => files[i]?.isImage).map((p) => ({ path: p.inner, file: p.file })),
    );

    const ceg = cegFromFolder(usable[0]?.root ?? "") || companyOf(files).ceg;
    if (files.every((f) => f.kind === "ismeretlen")) {
      setDone(null);
      setError(s("empty"));
      return;
    }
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
