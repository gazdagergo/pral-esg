import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useLocal } from "@/lib/store";
import { buildReport } from "../folyamat";
import {
  KEY_ANSWERS,
  KEY_CEG,
  KEY_INPUTS,
  KEY_OVERRIDES,
  FIELD_IDS,
  type Answers,
  type FieldId,
  type InputFile,
  type Overrides,
  type Value,
} from "../shared/types";
import { FieldRow } from "./FieldRow";
import { QuestionCard } from "./QuestionCard";
import { GROUP_ORDER, anomalyKey, groupOf, isAnswered, statusOf } from "./logic";
import { useS } from "./strings";
import mezok from "../shared/data/mezok.json";

const KEY_ACK = "esg.pult.ack";

export function Pult() {
  const s = useS();
  const [files, , filesReady] = useLocal<InputFile[]>(KEY_INPUTS, []);
  const [answers, setAnswers] = useLocal<Answers>(KEY_ANSWERS, {});
  const [overrides, setOverrides] = useLocal<Overrides>(KEY_OVERRIDES, {});
  const [ceg] = useLocal<string>(KEY_CEG, "");
  const [acked, setAcked] = useLocal<string[]>(KEY_ACK, []);

  const report = useMemo(() => buildReport(files, answers, overrides), [files, answers, overrides]);
  const status = statusOf(
    report.questions,
    report.anomalies,
    acked,
    answers,
    report.fields,
    overrides,
  );

  if (!filesReady) return null;
  if (files.length === 0) {
    return (
      <section className="py-10">
        <h1 className="text-3xl font-extrabold">{s("emptyTitle")}</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">{s("emptyBody")}</p>
        <Button asChild size="lg" className="mt-6">
          <Link to="/feltoltes">{s("emptyLink")}</Link>
        </Button>
      </section>
    );
  }

  const open = report.questions.filter((q) => !isAnswered(q, answers));
  const done = report.questions.filter((q) => isAnswered(q, answers));
  const byId = new Map(report.fields.map((f) => [f.id, f]));
  const cegnev =
    report.cegnev || mezok.cegek.find((c) => c.azonosito === (report.ceg || ceg))?.cegnev || "";
  const setOverride = (id: FieldId, v: Value | undefined) =>
    setOverrides((prev) => {
      const next = { ...prev };
      if (v === undefined) delete next[id];
      else next[id] = v;
      return next;
    });
  const preview = (file?: string) =>
    (files.find((f) => f.name === file || f.path === file) as { preview?: string } | undefined)
      ?.preview;
  const answerText = (v: boolean | number) =>
    typeof v === "boolean" ? s(v ? "answerYes" : "answerNo") : s("answerNum", { n: v });

  return (
    <section className="py-8">
      <h1 className="text-3xl font-extrabold">{s("title")}</h1>
      <p className="mt-2 text-muted-foreground">
        {cegnev ? `${s("company", { name: cegnev, year: mezok.targyev })} · ` : ""}
        {s("simulated")}
      </p>

      <div
        className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 border-y border-border py-4"
        role="status"
      >
        <p className="text-lg font-semibold">
          {status.ready
            ? s("statusDone")
            : s("statusLine", { q: status.openQuestions, w: status.openWarnings })}
        </p>
        {status.missing > 0 && (
          <p className="text-muted-foreground">{s("statusMissing", { n: status.missing })}</p>
        )}
        {status.ready && (
          <Button asChild size="lg" className="ml-auto">
            <Link to="/jelentes">{s("goReport")}</Link>
          </Button>
        )}
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-2">
        <div>
          <h2 className="text-xl font-bold">{s("questions")}</h2>
          {open.length === 0 ? (
            <p className="mt-3 text-muted-foreground">{s("noQuestions")}</p>
          ) : (
            <ul className="mt-3 space-y-4">
              {open.map((q) => (
                <QuestionCard
                  key={q.id}
                  question={q}
                  preview={preview(q.imageFile)}
                  onAnswer={(v) => setAnswers((prev) => ({ ...prev, [q.id]: v }))}
                />
              ))}
            </ul>
          )}
          {done.length > 0 && (
            <>
              <h3 className="mt-6 text-sm font-semibold text-muted-foreground">
                {s("questionsDone")}
              </h3>
              <ul className="mt-2 space-y-2">
                {done.map((q) => (
                  <li key={q.id} className="border-l-4 border-lampa-zold py-1 pl-4">
                    <p className="text-sm">{q.text}</p>
                    <p className="flex items-center gap-2 text-sm font-medium">
                      {answerText(answers[q.id] as boolean | number)}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setAnswers((prev) => {
                            const next = { ...prev };
                            delete next[q.id];
                            return next;
                          })
                        }
                      >
                        {s("change")}
                      </Button>
                    </p>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div>
          <h2 className="text-xl font-bold">{s("warnings")}</h2>
          {report.anomalies.length === 0 ? (
            <p className="mt-3 text-muted-foreground">{s("noWarnings")}</p>
          ) : (
            <ul className="mt-3 space-y-4">
              {report.anomalies.map((a) => {
                const key = anomalyKey(a);
                const isAcked = acked.includes(key);
                return (
                  <li
                    key={key}
                    className={`border-l-4 py-2 pl-4 ${isAcked ? "border-border" : "border-lampa-sarga"}`}
                  >
                    <p className={isAcked ? "text-muted-foreground" : "font-medium"}>
                      {s(`code_${a.code}`)}
                    </p>
                    {a.message && <p className="mt-1 text-sm text-muted-foreground">{a.message}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {a.code}
                      {a.file ? ` · ${a.file}` : ""}
                    </p>
                    <Button
                      variant={isAcked ? "ghost" : "outline"}
                      size="sm"
                      className="mt-1"
                      onClick={() =>
                        setAcked((prev) =>
                          isAcked ? prev.filter((k) => k !== key) : [...prev, key],
                        )
                      }
                    >
                      {isAcked ? s("undoAck") : s("ack")}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      <h2 className="mt-12 text-xl font-bold">{s("values")}</h2>
      <p className="mt-1 text-muted-foreground">{s("valuesLead")}</p>
      {GROUP_ORDER.map((g) => (
        <div key={g} className="mt-6">
          <h3 className="text-lg font-semibold">{s(`group_${g}`)}</h3>
          <ul className="mt-2 space-y-1">
            {FIELD_IDS.filter((id) => groupOf(id) === g).map((id) => (
              <FieldRow
                key={id}
                id={id}
                result={byId.get(id)}
                override={overrides[id]}
                onOverride={(v) => setOverride(id, v)}
              />
            ))}
          </ul>
        </div>
      ))}
    </section>
  );
}
