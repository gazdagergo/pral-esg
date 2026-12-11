import { useMemo } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useLocal } from "@/lib/store";
import { buildReport } from "../folyamat";
import { KEY_ANSWERS, KEY_CEG, KEY_INPUTS, KEY_OVERRIDES } from "../shared/types";
import type { Answers, InputFile, Overrides } from "../shared/types";
import { emissionItems, percent, topThree } from "./logic";
import { useS } from "./strings";

export function Javaslatok() {
  const s = useS();
  const [files, , ready] = useLocal<InputFile[]>(KEY_INPUTS, []);
  const [answers] = useLocal<Answers>(KEY_ANSWERS, {});
  const [overrides] = useLocal<Overrides>(KEY_OVERRIDES, {});
  const [ceg] = useLocal<string>(KEY_CEG, "");
  const report = useMemo(
    () => buildReport(files, answers, overrides, ceg || undefined),
    [files, answers, overrides, ceg],
  );
  const items = useMemo(() => emissionItems(report.fields), [report]);

  if (!ready) return null;
  if (files.length === 0 || items.length === 0) {
    const empty = files.length === 0;
    return (
      <section className="py-10">
        <h1 className="text-3xl font-extrabold">{s(empty ? "emptyTitle" : "noDataTitle")}</h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          {s(empty ? "emptyBody" : "noDataBody")}
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link to={empty ? "/feltoltes" : "/pult"}>{s(empty ? "emptyLink" : "noDataLink")}</Link>
        </Button>
      </section>
    );
  }

  const max = items[0]?.tonnes ?? 1;
  return (
    <section className="py-8">
      <h1 className="text-3xl font-extrabold">{s("title")}</h1>
      <p className="mt-2 max-w-xl text-muted-foreground">{s("intro")}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {report.cegnev ? `${report.cegnev} · ` : ""}
        {s("simulated")}
      </p>

      <h2 className="mt-8 text-xl font-bold">{s("chartTitle")}</h2>
      <p className="text-sm text-muted-foreground">{s("chartUnit")}</p>
      <ul className="mt-3 space-y-3">
        {items.map((it) => (
          <li key={it.id}>
            <div className="flex items-baseline justify-between gap-3 text-sm">
              <span className="font-medium">
                {s(it.id)}{" "}
                <span className="font-normal text-muted-foreground">
                  ({s(it.scope === 1 ? "scope1" : "scope2")})
                </span>
              </span>
              <span className="tabular-nums">
                {s("tonnes", { t: it.tonnes.toFixed(1) })} · {s("share", { p: percent(it.share) })}
              </span>
            </div>
            <div className="mt-1 h-3 w-full bg-muted" role="presentation">
              <div
                className="h-3 bg-foreground/60"
                style={{ width: `${Math.max(2, (it.tonnes / max) * 100)}%` }}
              />
            </div>
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-xl font-bold">{s("adviceTitle")}</h2>
      <ol className="mt-3 space-y-5">
        {topThree(items).map((it, i) => (
          <li key={it.id} className={i === 0 ? "border-l-4 border-[var(--signal)] pl-4" : "pl-5"}>
            <p className="font-semibold">
              {s(it.id)} · {s("adviceShare", { p: percent(it.share) })}
            </p>
            <p className="mt-1 max-w-xl">{s(`a.${it.id}` as "a.foldgaz")}</p>
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm text-muted-foreground">{s("ruleBased")}</p>
    </section>
  );
}
