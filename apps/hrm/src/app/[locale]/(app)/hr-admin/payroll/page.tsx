import { getLocale } from "next-intl/server";
import { ExternalLink } from "lucide-react";
import { getTranslations } from "next-intl/server";

/** HR Admin payroll entry point: redirect to the Payroll app. */
export default async function Page() {
  const locale = await getLocale();
  const t = await getTranslations({ locale, namespace: "payroll" });
  const payrollAppUrl =
    process.env.NEXT_PUBLIC_PAYROLL_APP_URL ??
    (process.env.NODE_ENV === "development" ? "http://localhost:3001" : null);

  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-6 text-center">
      <div className="text-[15px] text-ink-2">{t("crossApp.hrmDescription")}</div>
      {payrollAppUrl && (
        <a
          href={`${payrollAppUrl}/${locale}/dashboard`}
          className="inline-flex items-center gap-2 rounded-[12px] bg-orange-500 px-5 py-3 text-[14px] font-semibold text-white shadow-sm transition hover:bg-orange-600"
        >
          <ExternalLink className="h-4 w-4" />
          {t("crossApp.openPayrollApp")}
        </a>
      )}
    </div>
  );
}
