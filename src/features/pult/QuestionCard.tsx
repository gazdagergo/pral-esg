import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Question } from "../shared/types";
import { getPreview } from "../feltoltes/previews";
import { OcrButton } from "../ocr/OcrButton";
import { ocrGroup } from "../ocr/store";
import { useS as useOcrS } from "../ocr/strings";
import { sumLines } from "./logic";
import { useT } from "@/i18n";
import { questionText, SKIPPED } from "../tulajdonos";
import { useS as useOwnerS } from "../tulajdonos/strings";
import { useS } from "./strings";

type Props = {
  question: Question;
  /** Small data-URL preview of the scanned image, if the upload kept one. */
  preview?: string | undefined;
  onAnswer: (value: boolean | number | string) => void;
};

/** The invoice part's id prefix of the petrol question (kept in sync with szamlak/szamol.ts). */
const PETROL_PREFIX = "szamlak.scanbenzin.";

const fmt = (n: number) => n.toLocaleString("hu-HU", { maximumFractionDigits: 3 });

/**
 * One red question: yes/no buttons, or a number box that takes one number per line and adds
 * them up (so nobody has to sum a scanned statement by hand). Shows which file to look at.
 */
export function QuestionCard({ question, preview, onAnswer }: Props) {
  const s = useS();
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  const [byAi, setByAi] = useState(false);
  const ocr = useOcrS();
  const own = useOwnerS();
  const { lang } = useT();
  const shown = questionText(question, lang);

  // Full-size image while this upload is in memory; the small stored thumbnail after a reload.
  const full = question.imageFile ? getPreview(question.imageFile) : undefined;
  const src = full ?? preview;
  // The petrol question of a scanned statement: offer what the approved pages held.
  const petrolGroup = question.id.startsWith(PETROL_PREFIX)
    ? question.id.slice(PETROL_PREFIX.length)
    : null;
  const petrol = petrolGroup ? (ocrGroup(petrolGroup)?.petrol ?? null) : null;
  const total = sumLines(text);
  const lines = text.split(/[\n+;]/).filter((l) => l.trim() !== "").length;

  const submit = () => {
    if (total === null) return setBad(true);
    setBad(false);
    setByAi(false);
    onAnswer(total);
  };

  return (
    <li className="border-l-4 border-lampa-piros py-3 pl-4">
      <p className="font-medium">{shown.text}</p>
      {shown.hint && <p className="mt-1 text-sm text-muted-foreground">{shown.hint}</p>}
      {question.imageFile && (
        <div className="mt-2">
          <p className="text-sm">{s("fileToCheck", { file: question.imageFile })}</p>
          {src ? (
            <a href={src} target="_blank" rel="noreferrer" className="mt-2 block w-fit">
              <img
                src={src}
                alt={s("imageAlt")}
                className="max-h-[28rem] max-w-full rounded-sm border border-border"
              />
              <span className="mt-1 inline-block min-h-11 py-2 text-sm underline">
                {s("openFull")}
              </span>
            </a>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">
              {s("imageNoPreview", { file: question.imageFile })}
            </p>
          )}
        </div>
      )}
      {question.type === "igen-nem" ? (
        <div className="mt-3 flex gap-2">
          <Button variant="outline" onClick={() => onAnswer(true)} className="min-w-24">
            {s("yes")}
          </Button>
          <Button variant="outline" onClick={() => onAnswer(false)} className="min-w-24">
            {s("no")}
          </Button>
        </div>
      ) : question.type === "szoveg" ? (
        <form
          className="mt-3"
          onSubmit={(e) => {
            e.preventDefault();
            onAnswer(text.trim() === "" ? SKIPPED : text.trim());
          }}
        >
          <textarea
            rows={3}
            aria-label={own("textLabel")}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full max-w-md rounded-md border border-input bg-transparent px-3 py-2 text-base"
          />
          <p className="mt-1 text-sm text-muted-foreground">{own("textHelp")}</p>
          <div className="mt-2 flex gap-2">
            <Button type="submit" className="min-h-11">
              {s("save")}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="min-h-11"
              onClick={() => onAnswer(SKIPPED)}
            >
              {own("skip")}
            </Button>
          </div>
        </form>
      ) : (
        <form
          className="mt-3 flex flex-wrap items-start gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div>
            <textarea
              inputMode="decimal"
              rows={3}
              aria-label={s("numberLabel")}
              aria-invalid={bad}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setByAi(false);
                setBad(false);
              }}
              className="w-56 rounded-md border border-input bg-transparent px-3 py-2 text-base"
            />
            <p className="mt-1 text-sm text-muted-foreground">{s("linesHelp")}</p>
            {lines > 1 && total !== null && (
              <p className="mt-1 text-sm font-medium">{s("linesTotal", { n: fmt(total) })}</p>
            )}
            {bad && <p className="mt-1 text-sm text-destructive">{s("invalidNumber")}</p>}
            {byAi && (
              <p className="mt-1 text-sm font-medium">
                {ocr("marked")}
                <span className="block font-normal text-muted-foreground">{ocr("markedHelp")}</span>
              </p>
            )}
          </div>
          <Button type="submit" className="min-h-11">
            {s("save")}
          </Button>
        </form>
      )}
      {question.type === "szam" && question.imageFile && (
        <OcrButton imageUrl={full} file={question.imageFile} onApprove={(n) => onAnswer(n)} />
      )}
      {petrol !== null && petrol > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <p className="text-sm">{ocr("petrolFound", { n: fmt(petrol) })}</p>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={() => {
              setText(String(petrol).replace(".", ","));
              setBad(false);
              setByAi(true);
            }}
          >
            {ocr("petrolUse")}
          </Button>
        </div>
      )}
    </li>
  );
}
