import { createFileRoute } from "@tanstack/react-router";
import { useT } from "@/i18n";

export const Route = createFileRoute("/feltoltes")({ component: Feltoltes });

function Feltoltes() {
  const { t } = useT();
  return (
    <section className="py-10">
      <h1 className="text-3xl font-extrabold">{t("nav.feltoltes")}</h1>
      <p className="mt-4 text-muted-foreground">{t("stub.soon")}</p>
    </section>
  );
}
