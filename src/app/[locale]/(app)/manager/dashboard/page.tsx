import { setRequestLocale } from "next-intl/server";
import { getTranslations } from "next-intl/server";

import { ManagerDashboard } from "@/components/manager/manager-dashboard";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("manager");
  return <ManagerDashboard title={t("dashboard.title")} />;
}
