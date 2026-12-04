import { setRequestLocale } from "next-intl/server";

import { TeamSchedule } from "@/components/manager/team-schedule";

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <TeamSchedule />;
}
