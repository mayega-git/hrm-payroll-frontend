import { setRequestLocale } from "next-intl/server";

import { SupervisionDashboard } from "@/components/admin/supervision-dashboard";

export default async function AdminLandingPage({ params }: PageProps<"/[locale]/admin">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <SupervisionDashboard />;
}
