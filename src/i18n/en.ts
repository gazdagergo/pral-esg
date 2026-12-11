import type { hu } from "./hu";

export const en: Record<keyof typeof hu, string> = {
  "app.name": "ESG report",
  "nav.feltoltes": "Upload",
  "nav.ellenorzes": "Check",
  "nav.jelentes": "Report",
  "nav.about": "How it works",
  "nav.lang": "Magyar",
  "stub.soon": "This page is still being built.",
  "footer.ai":
    "This tool may use AI (only to read scanned images, and only with your permission). The result is not expert advice.",
  "footer.made": "Made in {hours} hours",
  "home.kicker": "Demo · made-up data",
  "home.title": "An ESG report from your invoices, in ten minutes instead of an afternoon",
  "home.lead":
    "Drop in the 2025 folder: the invoices, the statements, the records. It answers a few yes-or-no questions, the program works out the rest, and it shows where each number comes from. At the end you can download the report and the submission file. Your files are processed in your browser; we upload them nowhere.",
  "home.note": "Every company, invoice and person is made up (from the MKIK competition pack).",
  "home.cta": "Upload a folder",
  "about.title": "How it works",
  "about.problem": "The problem",
  "about.problemText":
    "A small company's customer or bank asks for ESG data. The data is in the invoices and the records, but nobody collects and calculates it, not even the accountant.",
  "about.solution": "The solution",
  "about.solutionText":
    'You drop in the folder. You answer yes-or-no questions. The check board shows what is done (green), what needs a look (yellow) and what asks you something (red). For every green number, the "Where from?" button shows the formula and the source.',
  "about.tech": "Under the hood",
  "about.techText":
    "React and TypeScript. The calculation is plain code, not a language model, so the same input always gives the same number. Files are processed in the browser. AI is used only to read scanned images, and only with your permission.",
  "about.next": "What comes next",
  "about.nextText":
    "NAV Online Invoice import, year-on-year comparison, and the official questionnaire once the chamber publishes its structure.",
  "about.honest": "What is still simulated",
  "about.honestText":
    "The companies (Kovászos Kenyér Kft., Precízfém Kft., Tiszaút Trans Kft.), the invoices, the people and the owner answers are made up, from the MKIK competition pack. The emission factors are the contest's common convention, not official figures.",
} as const;
