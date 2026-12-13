import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

import { Landing } from "@/components/marketing/landing";
import { redirect } from "@ksm/shared/i18n/navigation";
import { readSession } from "@ksm/shared/server/session";

export async function generateMetadata({
  params,
}: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "hrmLanding" });
  return {
    title: `KSM HRM — ${t("hero.eyebrow")}`,
    description: t("hero.sub"),
  };
}

/**
 * Platform entry point. Signed-in users go straight to their workspace (the
 * app layout then routes them to their role's home); visitors get the
 * marketing landing page instead of being dumped on the login form.
 */
export default async function RootPage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (session) {
    redirect({ href: "/dashboard", locale });
  }

  const build = process.env.NEXT_PUBLIC_BUILD_NUMBER;
  const sha = process.env.NEXT_PUBLIC_BUILD_SHA ?? "dev";

  return (
    <>
      <Landing />
      {build && (
        <span
          title={`Build #${build} — ${sha}`}
          style={{
            position: "fixed",
            bottom: 12,
            right: 12,
            zIndex: 9999,
            width: 32,
            height: 32,
            borderRadius: "50%",
            background: "#1a1a1a",
            color: "#fff",
            fontSize: 11,
            fontWeight: 700,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 2px 8px rgba(0,0,0,.35)",
            userSelect: "none",
            cursor: "default",
          }}
        >
          {build}
        </span>
      )}
    </>
  );
}
