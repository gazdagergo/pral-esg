import { createFileRoute } from "@tanstack/react-router";
import { Upload } from "@/features/feltoltes/Upload";
import { useS } from "@/features/feltoltes/strings";

export const Route = createFileRoute("/feltoltes")({ component: Feltoltes });

function Feltoltes() {
  const s = useS();
  return (
    <section className="py-10">
      <h1 className="mb-3 text-3xl font-extrabold">{s("title")}</h1>
      <Upload />
    </section>
  );
}
