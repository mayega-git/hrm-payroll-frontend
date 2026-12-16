import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";

import { DashboardContent } from "@/components/dashboard/dashboard-content";
import { roleHomePath } from "@ksm/shared/lib/roles";
import { readSession } from "@ksm/shared/server/session";

/** Slugs that have a dedicated route tree in this app (HRM). */
const HRM_SLUGS = new Set(["admin", "hr-admin", "employee", "controller", "doctor"]);

export default async function DashboardPage({ params }: PageProps<"/[locale]/dashboard">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (!session) redirect("/login");
  const home = roleHomePath(session.user.roles, session.user.permissions);

  // If the user's home slug exists in this app, redirect there.
  const slug = home.split("/")[1];
  if (home !== "/dashboard" && slug && HRM_SLUGS.has(slug)) redirect(home);

  // The user's role belongs to another app (e.g. Payroll Manager → Payroll app).
  if (home !== "/dashboard") {
    const t = await getTranslations({ locale, namespace: "common" });
    const payrollAppUrl =
      process.env.NEXT_PUBLIC_PAYROLL_APP_URL ??
      (process.env.NODE_ENV === "development" ? "http://localhost:3001" : null);
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4 text-center">
        <p className="text-[15px] text-ink-2">{t("wrongApp.hrmMessage")}</p>
        {payrollAppUrl && (
          <a
            href={`${payrollAppUrl}/${locale}/dashboard`}
            className="inline-flex items-center gap-2 rounded-[12px] bg-orange-500 px-5 py-3 text-[14px] font-semibold text-white shadow-sm transition hover:bg-orange-600"
          >
            {t("wrongApp.goToPayroll")}
          </a>
        )}
      </div>
    );
  }

  return <DashboardContent />;
}
