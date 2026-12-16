import { setRequestLocale } from "next-intl/server";

import { KpiDashboard } from "@/components/kpi/kpi-dashboard";

export default async function Page({ params }: PageProps<"/[locale]/controller/analytics">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <KpiDashboard variant="analytics" />;
}
