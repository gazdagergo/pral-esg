import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { LangProvider, useT } from "@/i18n";
import { useS as useJavaslatS } from "@/features/javaslatok/strings";
import appCss from "../styles.css?url";

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "ESG-jelentés · ESG report" },
      {
        name: "description",
        content: "ESG-jelentés a számláiból · ESG report from your invoices",
      },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: () => (
    <main className="mx-auto max-w-xl px-5 py-16">
      <h1 className="text-3xl font-extrabold">404</h1>
      <Link to="/" className="tap mt-4 inline-flex items-center underline">
        ←
      </Link>
    </main>
  ),
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="hu">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  return (
    <QueryClientProvider client={queryClient}>
      <LangProvider>
        <Layout>
          <Outlet />
        </Layout>
        <Toaster position="top-center" />
      </LangProvider>
    </QueryClientProvider>
  );
}

function Layout({ children }: { children: ReactNode }) {
  const { t, lang, setLang } = useT();
  const js = useJavaslatS();
  const nav = "tap inline-flex items-center px-2 text-sm font-medium underline-offset-4";
  return (
    <div className="min-h-dvh">
      <header className="border-b">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center gap-x-2 px-4">
          <Link to="/" className="tap mr-auto inline-flex items-center font-display font-extrabold">
            {t("app.name")}
          </Link>
          <Link to="/feltoltes" className={nav} activeProps={{ className: "underline" }}>
            {t("nav.feltoltes")}
          </Link>
          <Link to="/pult" className={nav} activeProps={{ className: "underline" }}>
            {t("nav.ellenorzes")}
          </Link>
          <Link to="/jelentes" className={nav} activeProps={{ className: "underline" }}>
            {t("nav.jelentes")}
          </Link>
          <Link to="/javaslatok" className={nav} activeProps={{ className: "underline" }}>
            {js("nav")}
          </Link>
          <Link to="/about" className={nav} activeProps={{ className: "underline" }}>
            {t("nav.about")}
          </Link>
          <button
            type="button"
            onClick={() => setLang(lang === "hu" ? "en" : "hu")}
            className="px-2 text-sm text-muted-foreground"
          >
            {t("nav.lang")}
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-16">{children}</main>
      <footer className="mx-auto max-w-3xl border-t px-4 py-6 text-sm text-muted-foreground">
        <p>{t("footer.ai")}</p>
      </footer>
    </div>
  );
}
