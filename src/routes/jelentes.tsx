import { createFileRoute } from "@tanstack/react-router";
import { useT } from "@/i18n";

export const Route = createFileRoute("/jelentes")({ component: Jelentes });

function Jelentes() {
  const { t } = useT();
  return (
    <section className="py-10">
      <h1 className="text-3xl font-extrabold">{t("nav.jelentes")}</h1>
      <p className="mt-4 text-muted-foreground">{t("stub.soon")}</p>
    </section>
  );
}
