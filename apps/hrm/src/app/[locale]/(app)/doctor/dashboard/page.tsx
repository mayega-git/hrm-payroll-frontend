import { setRequestLocale } from "next-intl/server";

import { DoctorDashboard } from "@/components/medical/doctor-dashboard";

export default async function Page({ params }: PageProps<"/[locale]/doctor/dashboard">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DoctorDashboard />;
}
