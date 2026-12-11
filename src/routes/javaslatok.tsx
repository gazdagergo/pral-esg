import { createFileRoute } from "@tanstack/react-router";
import { Javaslatok } from "@/features/javaslatok/Javaslatok";

export const Route = createFileRoute("/javaslatok")({ component: Javaslatok });
