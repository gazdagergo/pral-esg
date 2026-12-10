import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useT } from "@/i18n";
import { askAi } from "@/lib/ai";
import { newId, useLocal } from "@/lib/store";
import { addNote, removeNote, type Note } from "@/lib/notes";

export const Route = createFileRoute("/")({ component: Home });

/**
 * Landing + demo on one page: the story on top, the working thing right under it. Replace the
 * notes demo with the hackathon idea; keep the shape (one clear action, an honest empty state).
 */
function Home() {
  const { t } = useT();
  const [notes, setNotes] = useLocal<Note[]>("notes", []);
  const [draft, setDraft] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const ask = async () => {
    setBusy(true);
    const context = notes.map((n) => `- ${n.text}`).join("\n");
    const text = await askAi(`${question}\n\nNotes:\n${context}`);
    setAnswer(text ?? t("demo.aiOff"));
    setBusy(false);
  };

  return (
    <>
      <section className="py-10 sm:py-16">
        <span className="stamp text-sm">{t("home.kicker")}</span>
        <h1 className="mt-5 text-4xl leading-[1.05] font-extrabold sm:text-6xl">
          {t("home.title")}
        </h1>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">{t("home.lead")}</p>
        <Button asChild size="lg" className="mt-6">
          <a href="#demo">{t("home.cta")}</a>
        </Button>
      </section>

      <section id="demo" className="border-t pt-8">
        <h2 className="text-2xl font-semibold">{t("demo.title")}</h2>
        <form
          className="mt-4 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setNotes((prev) => addNote(prev, draft, newId()));
            setDraft("");
          }}
        >
          <Input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t("demo.placeholder")}
            aria-label={t("demo.placeholder")}
          />
          <Button type="submit" disabled={!draft.trim()}>
            {t("demo.add")}
          </Button>
        </form>

        {notes.length === 0 ? (
          <p className="mt-6 text-muted-foreground">{t("demo.empty")}</p>
        ) : (
          <ul className="mt-6 divide-y border-y">
            {notes.map((n) => (
              <li key={n.id} className="flex items-center gap-3 py-2">
                <span className="flex-1">{n.text}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setNotes((prev) => removeNote(prev, n.id))}
                >
                  {t("demo.remove")}
                </Button>
              </li>
            ))}
          </ul>
        )}

        <form
          className="mt-8 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void ask();
          }}
        >
          <Input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={t("demo.askPlaceholder")}
            aria-label={t("demo.askPlaceholder")}
          />
          <Button type="submit" variant="outline" disabled={busy || !question.trim()}>
            {busy ? t("demo.asking") : t("demo.ask")}
          </Button>
        </form>
        {answer && (
          <p className="mt-4 border-l-4 border-signal pl-4 whitespace-pre-line">{answer}</p>
        )}
      </section>
    </>
  );
}
