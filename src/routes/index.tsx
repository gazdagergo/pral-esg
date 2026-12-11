import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n";

export const Route = createFileRoute("/")({ component: Home });

/** Landing page: one story, one action. Nothing else competes with the upload button. */
function Home() {
  const { t } = useT();
  return (
    <section className="py-10 sm:py-16">
      <span className="stamp text-sm">{t("home.kicker")}</span>
      <h1 className="mt-5 text-4xl leading-[1.05] font-extrabold sm:text-6xl">{t("home.title")}</h1>
      <p className="mt-5 max-w-xl text-lg text-muted-foreground">{t("home.lead")}</p>
      <Button asChild size="lg" className="mt-8">
        <Link to="/feltoltes">{t("home.cta")}</Link>
      </Button>
      <p className="mt-8 max-w-xl text-sm text-muted-foreground">{t("home.note")}</p>
    </section>
  );
}
