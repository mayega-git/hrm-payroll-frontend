import { setRequestLocale } from "next-intl/server";

import { hasPermission } from "@ksm/shared/server/permissions";
import { readSession } from "@ksm/shared/server/session";
import { TrainingsCatalog } from "@/components/trainings/trainings-catalog";
import { TrainingRequestsPanel } from "@/components/trainings/training-requests-panel";

export default async function Page({ params }: PageProps<"/[locale]/hr-admin/trainings">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await readSession();
  const canManage = session ? hasPermission(session, "hrm:training:manage") : false;
  return (
    <>
      {canManage && <TrainingRequestsPanel />}
      <TrainingsCatalog />
    </>
  );
}
