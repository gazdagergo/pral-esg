import { createFileRoute } from "@tanstack/react-router";
import { useT, type Key } from "@/i18n";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "Hogyan működik / How it works" }] }),
  component: About,
});

// For judges: problem, solution, tech, next steps, and an honest list of what is simulated.
const SECTIONS: [Key, Key][] = [
  ["about.problem", "about.problemText"],
  ["about.solution", "about.solutionText"],
  ["about.tech", "about.techText"],
  ["about.next", "about.nextText"],
  ["about.honest", "about.honestText"],
];

function About() {
  const { t } = useT();
  return (
    <article className="py-10">
      <h1 className="text-4xl font-extrabold">{t("about.title")}</h1>
      <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-[12rem_1fr]">
        {SECTIONS.map(([title, text]) => (
          <div key={title} className="contents">
            <dt className="font-display text-lg font-semibold">{t(title)}</dt>
            <dd className="border-b pb-6 text-muted-foreground sm:border-b-0">{t(text)}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-10 text-sm text-muted-foreground">{t("footer.made", { hours: 4 })}</p>
    </article>
  );
}
