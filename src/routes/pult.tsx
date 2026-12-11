import { createFileRoute } from "@tanstack/react-router";
import { Pult } from "@/features/pult/Pult";

export const Route = createFileRoute("/pult")({ component: Pult });
