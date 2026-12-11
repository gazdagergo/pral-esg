import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n";
import type { FieldResult, Value } from "../shared/types";
import { FIELD_META, type FieldMeta, formatValue, parseNumber } from "./logic";
import { FIELD_NAMES_EN, useS } from "./strings";

type Props = {
  id: string;
  result?: FieldResult | undefined;
  override?: Value | undefined;
  onOverride: (value: Value | undefined) => void;
};

/** One green (or grey, when empty) value with the "Where from?" drop-down and a correction box. */
export function FieldRow({ id, result, override, onOverride }: Props) {
  const s = useS();
  const { lang } = useT();
  const meta = FIELD_META[id] as FieldMeta;
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState("");

  const overridden = override !== undefined;
  const shown = overridden ? override : (result?.value ?? null);
  const empty = shown === null;
  const name = lang === "en" ? (FIELD_NAMES_EN[id] ?? meta.name) : meta.name;
  const isBool = meta.type === "logikai";

  const save = () => {
    const n = parseNumber(text);
    if (n === null) return;
    onOverride(n);
    setEditing(false);
  };

  return (
    <li
      className={`border-l-4 py-2 pl-4 ${empty ? "border-border" : "border-lampa-zold"}`}
      data-field={id}
    >
      <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="w-10 text-sm text-muted-foreground tabular-nums">{id}</span>
        <span className="min-w-0 flex-1 basis-56">{name}</span>
        <span className={`font-semibold tabular-nums ${empty ? "text-muted-foreground" : ""}`}>
          {empty ? s("missing") : `${formatValue(meta, shown, lang)} ${meta.unit}`.trim()}
        </span>
      </div>
      {overridden && <p className="mt-1 pl-14 text-sm text-lampa-piros">{s("manual")}</p>}
      <div className="mt-1 flex flex-wrap gap-1 pl-10">
        <Button variant="ghost" size="sm" aria-expanded={open} onClick={() => setOpen(!open)}>
          {s("from")}
        </Button>
        {!editing && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setText(typeof shown === "number" ? String(shown) : "");
              setEditing(true);
            }}
          >
            {s("fix")}
          </Button>
        )}
        {overridden && !editing && (
          <Button variant="ghost" size="sm" onClick={() => onOverride(undefined)}>
            {s("fixReset")}
          </Button>
        )}
      </div>
      {editing && (
        <div className="mt-1 flex flex-wrap items-center gap-2 pl-10">
          {isBool ? (
            <>
              <Button
                variant="outline"
                onClick={() => {
                  onOverride(true);
                  setEditing(false);
                }}
              >
                {s("yes")}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  onOverride(false);
                  setEditing(false);
                }}
              >
                {s("no")}
              </Button>
            </>
          ) : (
            <>
              <Input
                inputMode="decimal"
                aria-label={name}
                value={text}
                onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && save()}
                className="h-11 w-40"
              />
              <Button onClick={save} disabled={parseNumber(text) === null}>
                {s("fixSave")}
              </Button>
            </>
          )}
          <Button variant="ghost" onClick={() => setEditing(false)}>
            {s("fixCancel")}
          </Button>
        </div>
      )}
      {open && (
        <div className="mt-2 ml-10 border-t border-border pt-2 text-sm">
          <p>
            <span className="text-muted-foreground">{s("formula")}: </span>
            {result?.formula || "–"}
          </p>
          <p className="mt-2 text-muted-foreground">{s("sourcesTitle")}</p>
          <ul className="mt-1 space-y-1">
            {overridden && (
              <li>
                {s("manualSource", {
                  orig:
                    result?.value === null || result?.value === undefined
                      ? "–"
                      : formatValue(meta, result.value, lang),
                })}
              </li>
            )}
            {(result?.sources ?? []).map((src, i) => (
              <li key={i}>
                {src.file}
                {src.where ? `: ${src.where}` : ""}
              </li>
            ))}
            {!overridden && !(result?.sources?.length ?? 0) && <li>{s("noSources")}</li>}
          </ul>
        </div>
      )}
    </li>
  );
}
