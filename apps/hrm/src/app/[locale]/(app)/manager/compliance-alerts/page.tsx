import { setRequestLocale } from "next-intl/server";

import { ComplianceAlerts } from "@/components/manager/compliance-alerts";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ComplianceAlerts />;
}
