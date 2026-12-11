/**
 * What the person approved from a scanned page, kept in the browser so the petrol question and the
 * "Honnan?" source line can refer to it. Plain reads and writes; safe where there is no window.
 */
import { readLocal, writeLocal } from "../lib/store";
import { monthGroup } from "./logic";

export const KEY_OCR = "esg.ocr";

export type OcrEntry = {
  /** Litres the person accepted as diesel / petrol from this page. */
  diesel: number;
  petrol: number;
  /** Lines that passed the check, and all lines (after the person's corrections). */
  checked: number;
  total: number;
  /** Sum of the line amounts (Ft) and the statement total printed on the page, if any. */
  amount: number;
  vegosszeg: number | null;
};

type Store = Record<string, OcrEntry>;

export function saveOcrEntry(file: string, entry: OcrEntry): void {
  writeLocal<Store>(KEY_OCR, { ...readLocal<Store>(KEY_OCR, {}), [file]: entry });
}

/** The approved reading of one file, only while its diesel litres still equal the saved answer. */
export function ocrNote(file: string, diesel: number): OcrEntry | null {
  const e = readLocal<Store>(KEY_OCR, {})[file];
  return e && Math.abs(e.diesel - diesel) < 0.005 ? e : null;
}

export type OcrGroup = OcrEntry & { pages: number };

/** All approved pages of one month, added up. `except` leaves one file out (the page being read). */
export function ocrGroup(group: string, except?: string): OcrGroup | null {
  const all = readLocal<Store>(KEY_OCR, {});
  const mine = Object.entries(all).filter(([f]) => monthGroup(f) === group && f !== except);
  if (!mine.length) return null;
  const sum: OcrGroup = {
    diesel: 0,
    petrol: 0,
    checked: 0,
    total: 0,
    amount: 0,
    vegosszeg: null,
    pages: mine.length,
  };
  for (const [, e] of mine) {
    sum.diesel += e.diesel;
    sum.petrol += e.petrol;
    sum.checked += e.checked;
    sum.total += e.total;
    sum.amount += e.amount;
    sum.vegosszeg ??= e.vegosszeg;
  }
  sum.petrol = Math.round(sum.petrol * 100) / 100;
  return sum;
}
