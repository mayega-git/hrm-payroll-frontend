import { setRequestLocale } from "next-intl/server";

import { DoctorReport } from "@/components/medical/doctor-report";

export default async function Page({ params }: PageProps<"/[locale]/doctor/medical/report">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <DoctorReport />;
}
