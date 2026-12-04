import { setRequestLocale } from "next-intl/server";

import { SupervisionDashboard } from "@/components/admin/supervision-dashboard";

export default async function Page({ params }: PageProps<"/[locale]/admin/dashboard">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SupervisionDashboard />;
}
