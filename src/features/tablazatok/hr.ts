/** Headcount, pay, training, accidents: M, S, J fields from the HR spreadsheets. Pure. */
import type { Anomaly, Answers, FieldId, InputFile, PartResult, Question } from "../shared/types";
import {
  TARGYEV,
  avg,
  field,
  firstOfKind,
  missingFields,
  norm,
  pct,
  candidateSheets,
  columnsAnomaly,
  findTable,
  readTable,
  rowsText,
  src,
  toIso,
  toNum,
} from "./tabla";
import { tText } from "./texts";

const MIN_BER_40 = 290_800;
const M_IDS: FieldId[] = ["M01", "M02", "M03", "M04", "M05", "M06", "M07", "M08", "M09", "M10"];
const J_IDS: FieldId[] = ["J01", "J02", "J03", "J04", "J05", "J06"];

export type Emp = {
  id: string;
  n: number;
  man: boolean;
  woman: boolean;
  hire: string | null;
  exit: string | null;
  permanent: boolean;
  hours: number;
  pay: number;
  training: number;
  ksz: boolean | null;
};

const EMP_ANCHOR = "torzsszam|dolgozo azonosito";
const EMP_COLS = {
  id: "torzsszam|dolgozo azonosito",
  nem: "nem",
  hire: "belepes",
  exit: "kilepes",
  contract: "munkaszerzodes",
  hours: "heti munkaora|munkaora",
  pay: "alapber|brutto ber",
  training: "kepzesi|kepzes",
  ksz: "kollektiv",
};

export function readEmployees(sheet: unknown[][] | null): Emp[] | null {
  const t = readTable(sheet, EMP_ANCHOR, EMP_COLS, ["ksz"]);
  if (!t) return null;
  return t.rows.map(({ cells, n }) => {
    const nem = norm(cells[t.col.nem]);
    const ksz = t.col.ksz >= 0 ? norm(cells[t.col.ksz]) : "";
    return {
      id: String(cells[t.col.id] ?? ""),
      n,
      man: nem.startsWith("f"),
      woman: nem.startsWith("n"),
      hire: toIso(cells[t.col.hire]),
      exit: toIso(cells[t.col.exit]),
      permanent: norm(cells[t.col.contract]).startsWith("hatarozatlan"),
      hours: toNum(cells[t.col.hours]) ?? 40,
      pay: toNum(cells[t.col.pay]) ?? 0,
      training: toNum(cells[t.col.training]) ?? 0,
      ksz: ksz === "igen" ? true : ksz === "nem" ? false : null,
    };
  });
}

const YEAR_START = `${TARGYEV}-01-01`;
const YEAR_END = `${TARGYEV}-12-31`;
const hourly = (e: Emp) => e.pay / ((e.hours * 52) / 12);

/** Pure core: employees in, M and J fields out. */
export function peopleFields(emps: Emp[], file: string) {
  const yearEnd = emps.filter((e) => (e.hire ?? "") <= YEAR_END && (!e.exit || e.exit > YEAR_END));
  const leavers = emps.filter((e) => e.exit && e.exit >= YEAR_START && e.exit <= YEAR_END);
  const opening = emps.filter(
    (e) => (e.hire ?? "") < YEAR_START && (!e.exit || e.exit >= YEAR_START),
  );
  const men = yearEnd.filter((e) => e.man);
  const women = yearEnd.filter((e) => e.woman);
  const at = (list: Emp[]) => src(file, `Munkavállalók lap, ${rowsText(list.map((e) => e.n))}`);
  const count = (list: Emp[]) => [at(list)];

  const total = yearEnd.length;
  const m10 = pct(leavers.length, (opening.length + total) / 2);
  const minOk = (e: Emp) => e.pay >= (MIN_BER_40 * e.hours) / 40;
  const below = yearEnd.filter((e) => !minOk(e));

  const menPay = avg(men.map(hourly));
  const womenPay = avg(women.map(hourly));
  const gap = men.length && women.length && menPay > 0 ? ((menPay - womenPay) / menPay) * 100 : 0;

  const kszKnown = yearEnd.length > 0 && yearEnd.every((e) => e.ksz !== null);
  const kszShare = pct(yearEnd.filter((e) => e.ksz).length, total);

  const fields = [
    field("M01", total, count(yearEnd)),
    field("M02", men.length, count(men)),
    field("M03", women.length, count(women)),
    field("M04", pct(women.length, total), count(yearEnd)),
    field("M05", yearEnd.filter((e) => e.permanent).length, count(yearEnd)),
    field("M06", yearEnd.filter((e) => !e.permanent).length, count(yearEnd)),
    field("M07", yearEnd.filter((e) => e.hours >= 40).length, count(yearEnd)),
    field("M08", yearEnd.filter((e) => e.hours < 40).length, count(yearEnd)),
    field("M09", leavers.length, count(leavers)),
    field("M10", m10, [
      at(opening),
      at(leavers),
      src(file, `nyitó létszám ${opening.length} fő, záró létszám ${total} fő`),
    ]),
    field("J01", below.length === 0, count(yearEnd)),
    field("J02", gap, count([...men, ...women])),
    field("J03", kszKnown ? kszShare : null, count(yearEnd)),
    field("J04", avg(men.map((e) => e.training)), count(men)),
    field("J05", avg(women.map((e) => e.training)), count(women)),
    field("J06", avg(yearEnd.map((e) => e.training)), count(yearEnd)),
  ];

  const anomalies: Anomaly[] = [];
  if (below.length > 0) {
    anomalies.push({
      code: "MINIMALBER_ALATT",
      message: tText("hu", "a.MINIMALBER_ALATT", {
        n: below.length,
        ids: below.map((e) => e.id).join(", "),
      }),
      file,
      fields: ["J01"],
    });
  }
  return { fields, anomalies, kszKnown };
}

type Accident = { n: number; date: string; days: number; fatal: boolean };

export function accidentFields(rows: Accident[], hours: number | null, file: string) {
  const real = rows.filter((a) => a.days >= 1 || a.fatal);
  const fatal = rows.filter((a) => a.fatal);
  const list = (xs: Accident[]) =>
    xs.length === 0
      ? [src(file, "Munkabalesetek lap: nincs ilyen bejegyzés")]
      : xs.map((a) =>
          src(file, `Munkabalesetek lap, ${a.n}. sor: ${a.date}, ${a.days} nap munkaképtelenség`),
        );
  return [
    field("S01", real.length, list(real)),
    field("S02", fatal.length, list(fatal)),
    field("S04", hours === null || hours <= 0 ? null : (real.length / hours) * 1_000_000, [
      ...list(real),
      src(file, `ledolgozott órák: ${hours ?? "?"}`),
    ]),
  ];
}

export function processHr(files: InputFile[], answers: Answers = {}): PartResult {
  const fields: PartResult["fields"] = [];
  const anomalies: Anomaly[] = [];
  const questions: Question[] = [];

  const hr = firstOfKind(files, "letszam");
  const empFound = hr ? findTable(hr, "munkavallalok", EMP_ANCHOR, EMP_COLS, ["ksz"]) : null;
  const emps = hr
    ? (candidateSheets(hr, "munkavallalok").map(readEmployees).find(Boolean) ?? null)
    : null;
  if (hr && !emps && empFound) anomalies.push(columnsAnomaly(hr, empFound.missing, ["M01"]));
  let hours: number | null = null;
  if (hr && emps) {
    const people = peopleFields(emps, hr.name);
    fields.push(...people.fields);
    anomalies.push(...people.anomalies);
    if (!people.kszKnown) {
      const q: Question = {
        id: "J03",
        text: tText("hu", "q.J03"),
        type: "szam",
        fields: ["J03"],
        hint: tText("hu", "h.J03"),
      };
      questions.push(q);
      const a = answers["J03"];
      const j03 = fields.find((f) => f.id === "J03");
      if (j03 && typeof a === "number" && Number.isFinite(a)) {
        j03.value = a;
        j03.sources = [src("Cégvezetői válasz", q.text)];
      }
    }
    const t = findTable(hr, "ledolgozott", "ledolgozott", { v: "ledolgozott" }).table;
    if (t) {
      const col = t.col.v;
      hours = t.rows.reduce((sum, r) => sum + (toNum(r.cells[col]) ?? 0), 0);
      fields.push(
        field("S03", hours, [
          src(hr.name, `Ledolgozott órák lap, ${rowsText(t.rows.map((r) => r.n))}`),
        ]),
      );
    }
  } else {
    fields.push(...missingFields([...M_IDS, ...J_IDS], hr?.name ?? "bérszámfejtési összesítő"));
  }
  if (!fields.some((f) => f.id === "S03")) {
    fields.push(...missingFields(["S03"], hr?.name ?? "bérszámfejtési összesítő"));
  }

  const acc = firstOfKind(files, "baleset");
  const accFound = acc
    ? findTable(acc, "baleset", "munkakeptelenseg|kieses", {
        date: "datum",
        days: "munkakeptelenseg|kieses",
        fatal: "halalos",
      })
    : null;
  const accTable = accFound?.table ?? null;
  if (acc && accFound && !accTable) {
    anomalies.push(columnsAnomaly(acc, accFound.missing, ["S01"]));
  }
  if (acc && accTable) {
    const rows = accTable.rows.map(({ cells, n }) => ({
      n,
      date: toIso(cells[accTable.col.date]) ?? String(cells[accTable.col.date] ?? ""),
      days: toNum(cells[accTable.col.days]) ?? 0,
      fatal: norm(cells[accTable.col.fatal]) === "igen",
    }));
    fields.push(...accidentFields(rows, hours, acc.name));
  } else {
    fields.push(
      ...missingFields(["S01", "S02", "S04"], acc?.name ?? "munkabaleseti nyilvántartás"),
    );
  }

  return { fields, anomalies, questions };
}
