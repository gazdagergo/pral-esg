import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";
import { useLocal } from "@/lib/store";
import {
  buildReport,
  missingFields,
  OVERRIDE_FILE,
  submissionFileName,
  toSubmissionJson,
} from "../folyamat";
import mezok from "../shared/data/mezok.json";
import {
  KEY_ANSWERS,
  KEY_CEG,
  KEY_INPUTS,
  KEY_OVERRIDES,
  type Answers,
  type InputFile,
  type Overrides,
} from "../shared/types";
import { ownerRows } from "../tulajdonos";
import { formatValue, groupFields, META, questionnaire, sourceLine, summarize } from "./logic";
import { useS } from "./strings";

/** On paper only the report stays: no menu bar, no buttons. The legal footer line stays. */
const PRINT_CSS = `@media print { header { display: none !important; } main { max-width: none !important; } }`;

function download(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export function Report() {
  const s = useS();
  const { t, lang } = useT();
  const [files, , r1] = useLocal<InputFile[]>(KEY_INPUTS, []);
  const [answers, , r2] = useLocal<Answers>(KEY_ANSWERS, {});
  const [overrides, , r3] = useLocal<Overrides>(KEY_OVERRIDES, {});
  const [ceg, , r4] = useLocal<string>(KEY_CEG, "");
  const ready = r1 && r2 && r3 && r4;

  const report = useMemo(
    () => buildReport(files, answers, overrides, ceg || undefined),
    [files, answers, overrides, ceg],
  );

  if (!ready) return <p className="py-10 text-muted-foreground">{s("loading")}</p>;
  if (files.length === 0) {
    return (
      <div className="py-10">
        <h1 className="text-3xl font-extrabold">{s("emptyTitle")}</h1>
        <Button asChild size="lg" className="mt-6">
          <Link to="/feltoltes">{s("emptyLink")}</Link>
        </Button>
      </div>
    );
  }

  const missing = missingFields(report).length;
  const rows = questionnaire(report, lang);
  const owner = ownerRows(report, lang);
  const sum = summarize(report, lang);

  return (
    <article className="py-8">
      <style>{PRINT_CSS}</style>
      <p className="border-l-4 border-signal pl-3 text-sm">{t("footer.ai")}</p>

      <header className="mt-6 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold">{s("title")}</h1>
          <p className="mt-1 text-xl">{report.cegnev || "–"}</p>
          <p className="num mt-1 text-sm text-muted-foreground">
            {s("id")} {report.ceg || "–"} · {s("year")} {mezok.targyev}
          </p>
        </div>
        <span className="stamp text-sm">{s("simulated")}</span>
      </header>

      <div className="mt-6 flex flex-wrap items-center gap-3 print:hidden">
        <Button size="lg" onClick={() => window.print()}>
          {s("pdf")}
        </Button>
        <Button
          size="lg"
          variant="outline"
          onClick={() =>
            download(
              submissionFileName(report.ceg),
              JSON.stringify(toSubmissionJson(report), null, 2),
            )
          }
          disabled={!report.ceg}
        >
          {s("json")}
        </Button>
        <p className="w-full text-sm text-muted-foreground">{s("pdfHint")}</p>
      </div>

      {missing > 0 && (
        <p role="alert" className="mt-6 border-l-4 border-lampa-sarga pl-3 print:hidden">
          {s("missing", { n: missing })}{" "}
          <Link to="/pult" className="tap inline-flex items-center underline">
            {s("missingLink")}
          </Link>
        </p>
      )}

      <section className="mt-8 max-w-2xl break-inside-avoid">
        <h2 className="text-2xl font-extrabold">{s("summary")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{s("summaryNote")}</p>
        <ul className="mt-3 space-y-1">
          <li>{s("sumEnergy", sum.v)}</li>
          <li>{s("sumGhg", sum.v)}</li>
          <li>{s("sumWater", sum.v)}</li>
          <li>{s("sumWaste", sum.v)}</li>
          <li>{s("sumPeople", sum.v)}</li>
          <li>{s("sumAccidents", sum.v)}</li>
        </ul>
        {sum.watch.length > 0 && (
          <>
            <h3 className="mt-4 font-extrabold">{s("watchTitle")}</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              {sum.watch.map((w) => (
                <li key={w.code}>{s(`watch_${w.code}` as "watch_KIUGRO_ERTEK", { n: w.n })}</li>
              ))}
            </ul>
          </>
        )}
      </section>

      <h2 className="mt-10 text-2xl font-extrabold">{s("values")}</h2>
      {groupFields(report.fields).map((g) => (
        <section key={g.key} className="mt-6">
          <h3 className="font-extrabold">
            <span className="num text-muted-foreground">VSME {g.key}</span>{" "}
            {s(`group.${g.key}` as "group.B3")}
          </h3>
          <table className="mt-2 w-full border-t text-sm">
            <thead className="sr-only">
              <tr>
                <th>{s("id")}</th>
                <th>{s("thField")}</th>
                <th>{s("thValue")}</th>
              </tr>
            </thead>
            <tbody>
              {g.fields.map((f) => {
                const fixed = f.formula === OVERRIDE_FILE;
                const line = sourceLine(f.sources, (n) => s("more", { n }));
                return (
                  <tr key={f.id} className="break-inside-avoid border-b align-top">
                    <td className="num w-12 py-2 pr-2 text-muted-foreground">{f.id}</td>
                    <td className="py-2 pr-3">
                      {META.get(f.id)?.megnevezes}
                      {fixed && <span className="ml-2 font-medium">({s("fixed")})</span>}
                      {line && <div className="text-xs text-muted-foreground">{line}</div>}
                    </td>
                    <td className="num py-2 text-right font-medium whitespace-nowrap">
                      {formatValue(f.id, f.value, lang)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}

      <h2 className="mt-10 text-2xl font-extrabold">{s("anomalies")}</h2>
      {report.anomalies.length === 0 ? (
        <p className="mt-2 text-muted-foreground">{s("noAnomalies")}</p>
      ) : (
        <ul className="mt-2 divide-y border-y">
          {report.anomalies.map((a, i) => (
            <li key={i} className="break-inside-avoid py-2 text-sm">
              {a.message}{" "}
              <span className="num text-xs text-muted-foreground">
                {a.code}
                {a.fields.length > 0 && ` · ${a.fields.join(", ")}`}
              </span>
            </li>
          ))}
        </ul>
      )}

      {owner.length > 0 && (
        <>
          <h2 className="mt-10 text-2xl font-extrabold">{s("owner")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{s("ownerNote")}</p>
          <dl className="mt-3 border-t text-sm">
            {owner.map((o) => (
              <div key={o.id} className="break-inside-avoid border-b py-2">
                <dt className="text-muted-foreground">{o.label}</dt>
                <dd className="font-medium">
                  {o.answer}
                  {o.source && (
                    <span className="ml-2 text-xs font-normal text-muted-foreground">
                      ({o.source})
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}

      <h2 className="mt-10 text-2xl font-extrabold">{s("questionnaire")}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{s("questionnaireNote")}</p>
      <table className="mt-3 w-full border-t text-sm">
        <thead className="sr-only">
          <tr>
            <th>{s("qNum")}</th>
            <th>{s("qNum")}</th>
            <th>{s("qAnswer")}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((q) => (
            <tr key={q.id} className="break-inside-avoid border-b align-top">
              <td className="num w-12 py-2 pr-2 text-muted-foreground">{q.id}</td>
              <td className="py-2 pr-3">{q.text}</td>
              <td className="num py-2 text-right font-medium whitespace-nowrap">{q.answer}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </article>
  );
}
