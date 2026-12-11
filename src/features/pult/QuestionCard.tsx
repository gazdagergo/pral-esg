import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { Question } from "../shared/types";
import { OcrButton } from "../ocr/OcrButton";
import { useS as useOcrS } from "../ocr/strings";
import { parseNumber } from "./logic";
import { useS } from "./strings";

type Props = {
  question: Question;
  /** Small data-URL preview of the scanned image, if the upload kept one. */
  preview?: string | undefined;
  onAnswer: (value: boolean | number) => void;
};

/** One red question: yes/no buttons or a number box (with the scan next to it, if any). */
export function QuestionCard({ question, preview, onAnswer }: Props) {
  const s = useS();
  const [text, setText] = useState("");
  const [bad, setBad] = useState(false);
  const [byAi, setByAi] = useState(false);
  const ocr = useOcrS();

  const submit = () => {
    const n = parseNumber(text);
    if (n === null) return setBad(true);
    setBad(false);
    setByAi(false);
    onAnswer(n);
  };

  return (
    <li className="border-l-4 border-lampa-piros py-3 pl-4">
      <p className="font-medium">{question.text}</p>
      {question.hint && <p className="mt-1 text-sm text-muted-foreground">{question.hint}</p>}
      {question.imageFile &&
        (preview ? (
          <img
            src={preview}
            alt={s("imageAlt")}
            className="mt-2 max-h-40 rounded-sm border border-border"
          />
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">
            {s("imageNoPreview", { file: question.imageFile })}
          </p>
        ))}
      {question.type === "igen-nem" ? (
        <div className="mt-3 flex gap-2">
          <Button variant="outline" onClick={() => onAnswer(true)} className="min-w-24">
            {s("yes")}
          </Button>
          <Button variant="outline" onClick={() => onAnswer(false)} className="min-w-24">
            {s("no")}
          </Button>
        </div>
      ) : (
        <form
          className="mt-3 flex flex-wrap items-start gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div>
            <Input
              inputMode="decimal"
              aria-label={s("numberLabel")}
              aria-invalid={bad}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                setByAi(false);
              }}
              className="h-11 w-40"
            />
            {bad && <p className="mt-1 text-sm text-destructive">{s("invalidNumber")}</p>}
            {byAi && (
              <p className="mt-1 text-sm font-medium">
                {ocr("marked")}
                <span className="block font-normal text-muted-foreground">{ocr("markedHelp")}</span>
              </p>
            )}
          </div>
          <Button type="submit">{s("save")}</Button>
        </form>
      )}
      {question.type === "szam" && question.imageFile && (
        <OcrButton
          imageUrl={preview}
          onRead={(n) => {
            setText(String(n).replace(".", ","));
            setBad(false);
            setByAi(true);
          }}
        />
      )}
    </li>
  );
}
