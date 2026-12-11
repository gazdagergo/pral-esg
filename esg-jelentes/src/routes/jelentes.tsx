import { createFileRoute } from "@tanstack/react-router";
import { Report } from "@/features/jelentes/Report";

export const Route = createFileRoute("/jelentes")({ component: Jelentes });

function Jelentes() {
  return <Report />;
}
