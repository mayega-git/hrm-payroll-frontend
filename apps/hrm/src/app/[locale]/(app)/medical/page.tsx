import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { FitnessOverview } from "@/components/medical/fitness-overview";
import { MedicalOverview } from "@/components/medical/medical-overview";
import { hasPermission } from "@ksm/shared/server/permissions";
import { readSession } from "@ksm/shared/server/session";

export default async function MedicalIndexPage({
  params,
}: PageProps<"/[locale]/medical">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (!session) redirect("/login");

  const canFull = hasPermission(session, "hrm:medical:read"); // occupational physician
  const canFitness = hasPermission(session, "hrm:medical:fitness"); // HR — conclusion only

  // Plain employees see neither → self-service view.
  if (!canFull && !canFitness) redirect("/medical/mine");

  // Medical confidentiality: HR gets the fitness conclusions only; the physician the full record.
  return canFull ? <MedicalOverview /> : <FitnessOverview />;
}
