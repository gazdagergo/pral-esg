/**
 * Two languages, Hungarian first. Every key lives in both files (a test checks it). Components
 * call `const { t, lang, setLang } = useT()`; `{name}` placeholders are filled by `t(key, vars)`.
 */
import { createContext, createElement, useContext, type ReactNode } from "react";
import { useLocal } from "../lib/store";
import { hu } from "./hu";
import { en } from "./en";

export type Lang = "hu" | "en";
export type Key = keyof typeof hu;
export const dictionaries: Record<Lang, Record<Key, string>> = { hu, en };

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>) {
  let s = dictionaries[lang][key] ?? dictionaries.hu[key] ?? key;
  for (const [k, v] of Object.entries(vars ?? {})) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: Key, vars?: Record<string, string | number>) => string;
};
const LangContext = createContext<Ctx | null>(null);

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useLocal<Lang>("lang", "hu");
  const value: Ctx = { lang, setLang, t: (key, vars) => translate(lang, key, vars) };
  return createElement(LangContext.Provider, { value }, children);
}

export function useT(): Ctx {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useT needs <LangProvider>");
  return ctx;
}

/**
 * Per-feature strings, so parallel cards never edit the same file:
 *   // src/features/swap/strings.ts
 *   export const useS = defineStrings({ hu: { title: "Csere" }, en: { title: "Swap" } });
 *   // in a component: const s = useS(); s("title")
 */
export function defineStrings<K extends string>(strings: {
  hu: Record<K, string>;
  en: Record<K, string>;
}) {
  return function useStrings() {
    const { lang } = useT();
    return (key: K, vars?: Record<string, string | number>) => {
      let s = strings[lang][key] ?? strings.hu[key] ?? key;
      for (const [k, v] of Object.entries(vars ?? {})) s = s.replaceAll(`{${k}}`, String(v));
      return s;
    };
  };
}
