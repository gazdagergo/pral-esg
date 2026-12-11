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
import { YesNoRow } from "./YesNoRow";
import { useT } from "@/i18n";
import { questionText, SKIPPED } from "../tulajdonos";
import { QuestionCard } from "./QuestionCard";
import {
  GROUP_ORDER,
  groupAnomalies,
  groupOf,
  handledScans,
  isAnswered,
  isCompact,
  isRequired,
  statusOf,
  type AnomalyGroup,
} from "./logic";
import { useS } from "./strings";
import { useS as useUploadS } from "../feltoltes/strings";
import { fileState, fixOf, isFailed } from "../feltoltes/logic";
import mezok from "../shared/data/mezok.json";

const KEY_ACK = "esg.pult.ack";

/** "N findings in F files", opened to the per-file list. */
function GroupDetails({ group }: { group: AnomalyGroup }) {
  const s = useS();
  const n = group.items.length;
  return (
    <details className="mt-1">
      <summary className="min-h-11 cursor-pointer py-2 text-sm text-muted-foreground">
        {group.files.length > 0
          ? s("countFiles", { n, f: group.files.length })
          : s("countOnly", { n })}
      </summary>
      <ul className="space-y-1 pb-2 text-sm">
        {group.files.length > 0
          ? group.files.map((f) => (
              <li key={f}>
                <span className="num">{f}</span>
                {group.items
                  .filter((a) => a.file === f)
                  .map((a, i) => (
                    <span key={i} className="block text-muted-foreground">
                      {a.message}
                    </span>
                  ))}
              </li>
            ))
          : group.items.map((a, i) => (
              <li key={i} className="text-muted-foreground">
                {a.message}
              </li>
            ))}
      </ul>
    </details>
  );
}

export function Pult() {
  const s = useS();
  const us = useUploadS();
  const { lang } = useT();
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

  const failedFiles = files.filter(isFailed);
  const states = files.map(fileState);
  const count = (k: string) => states.filter((x) => x === k).length;
  const handled = handledScans(report.questions, answers);
  const groups = groupAnomalies(report.anomalies, handled);
  const checkGroups = groups.filter((g) => g.level === "check");
  const infoGroups = groups.filter((g) => g.level === "info");
  const compact = report.questions.filter(isCompact);
  const optional = report.questions.filter((q) => !isRequired(q));
  const cards = report.questions.filter(
    (q) => isRequired(q) && !isCompact(q) && !isAnswered(q, answers),
  );
  const doneCards = report.questions.filter(
    (q) => isRequired(q) && !isCompact(q) && isAnswered(q, answers),
  );
  const progressLine = status.ready
    ? s("statusDone")
    : s(
        status.openQuestions > 0 && status.openWarnings > 0
          ? "progressBoth"
          : status.openQuestions > 0
            ? "progress"
            : "progressWarn",
        { q: status.openQuestions, w: status.openWarnings },
      );
  const setAnswer = (id: string, v: boolean | number | string) =>
    setAnswers((prev) => ({ ...prev, [id]: v }));
  const clearAnswer = (id: string) =>
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[id];
      return next;
    });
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
  const answerText = (v: boolean | number | string) =>
    typeof v === "boolean"
      ? s(v ? "answerYes" : "answerNo")
      : typeof v === "string"
        ? v === SKIPPED
          ? s("skipped")
          : v
        : s("answerNum", { n: v });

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
        <p className="text-lg font-semibold">{progressLine}</p>
        {status.missing > 0 && (
          <p className="text-muted-foreground">{s("statusMissing", { n: status.missing })}</p>
        )}
        {failedFiles.length > 0 && (
          <p className="font-medium">{s("filesFailed", { n: failedFiles.length })}</p>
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
          {cards.length === 0 && compact.length === 0 && optional.length === 0 && (
            <p className="mt-3 text-muted-foreground">{s("noQuestions")}</p>
          )}
          {cards.length > 0 && (
            <ul className="mt-3 space-y-4">
              {cards.map((q) => (
                <QuestionCard
                  key={q.id}
                  question={q}
                  preview={preview(q.imageFile)}
                  onAnswer={(v) => setAnswer(q.id, v)}
                />
              ))}
            </ul>
          )}
          {compact.length > 0 && (
            <>
              <h3 className="mt-6 text-sm font-semibold text-muted-foreground">{s("quick")}</h3>
              <ul className="mt-1 border-t border-border">
                {compact.map((q) => {
                  const shown = questionText(q, lang);
                  const a = answers[q.id];
                  return (
                    <YesNoRow
                      key={q.id}
                      text={shown.text}
                      hint={shown.hint}
                      value={typeof a === "boolean" ? a : undefined}
                      onChange={(v) => setAnswer(q.id, v)}
                    />
                  );
                })}
              </ul>
            </>
          )}
          {optional.length > 0 && (
            <details className="mt-6 border-t border-border">
              <summary className="min-h-11 cursor-pointer py-3 font-semibold">
                {s("optionalTitle", { n: optional.length })}
              </summary>
              <p className="text-sm text-muted-foreground">{s("optionalLead")}</p>
              <ul className="mt-3 space-y-4">
                {optional.map((q) =>
                  isAnswered(q, answers) ? (
                    <li key={q.id} className="border-l-4 border-border py-1 pl-4">
                      <p className="text-sm">{questionText(q, lang).text}</p>
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        {answerText(answers[q.id] as boolean | number | string)}
                        <Button variant="ghost" size="sm" onClick={() => clearAnswer(q.id)}>
                          {s("change")}
                        </Button>
                      </p>
                    </li>
                  ) : (
                    <QuestionCard key={q.id} question={q} onAnswer={(v) => setAnswer(q.id, v)} />
                  ),
                )}
              </ul>
            </details>
          )}
          {doneCards.length > 0 && (
            <>
              <h3 className="mt-6 text-sm font-semibold text-muted-foreground">
                {s("questionsDone")}
              </h3>
              <ul className="mt-2 space-y-2">
                {doneCards.map((q) => (
                  <li key={q.id} className="border-l-4 border-lampa-zold py-1 pl-4">
                    <p className="text-sm">{q.text}</p>
                    <p className="flex items-center gap-2 text-sm font-medium">
                      {answerText(answers[q.id] as boolean | number | string)}
                      <Button variant="ghost" size="sm" onClick={() => clearAnswer(q.id)}>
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
          <h2 className="text-xl font-bold">{s("checkTitle")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{s("checkLead")}</p>
          <p className="mt-2 text-sm text-muted-foreground">
            {s("filesLine", {
              total: files.length,
              ok: count("ok"),
              ai: count("ai"),
              scan: count("scan"),
            })}
          </p>
          {failedFiles.length > 0 && (
            <div className="mt-3 border-l-4 border-lampa-sarga py-2 pl-4">
              <p className="font-medium">{s("failedGroup", { n: failedFiles.length })}</p>
              <ul className="mt-1 space-y-1 text-sm">
                {failedFiles.map((f) => (
                  <li key={f.path}>
                    <span className="num break-all">{f.path}</span>
                    <span className="block text-muted-foreground">{us(`fix.${fixOf(f)}`)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {checkGroups.length === 0 ? (
            <p className="mt-3 text-muted-foreground">{s("noCheck")}</p>
          ) : (
            <ul className="mt-3 space-y-4">
              {checkGroups.map((g) => {
                const isAcked = g.keys.every((k) => acked.includes(k));
                return (
                  <li
                    key={g.code}
                    className={`border-l-4 py-2 pl-4 ${isAcked ? "border-border" : "border-lampa-sarga"}`}
                  >
                    <p className={isAcked ? "text-muted-foreground" : "font-medium"}>
                      {s(`code_${g.code}`)}
                    </p>
                    <GroupDetails group={g} />
                    <Button
                      variant={isAcked ? "ghost" : "outline"}
                      size="sm"
                      className="mt-1"
                      onClick={() =>
                        setAcked((prev) =>
                          isAcked
                            ? prev.filter((k) => !g.keys.includes(k))
                            : [...new Set([...prev, ...g.keys])],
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
          {infoGroups.length > 0 && (
            <details className="mt-6 border-t border-border">
              <summary className="min-h-11 cursor-pointer py-3 font-semibold">
                {s("infoTitle", { n: infoGroups.reduce((n, g) => n + g.items.length, 0) })}
              </summary>
              <p className="text-sm text-muted-foreground">{s("infoLead")}</p>
              <ul className="mt-3 space-y-3">
                {infoGroups.map((g) => (
                  <li key={g.code} className="border-l-4 border-border py-1 pl-4">
                    <p className="text-sm">{s(`code_${g.code}`)}</p>
                    <GroupDetails group={g} />
                  </li>
                ))}
              </ul>
            </details>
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
