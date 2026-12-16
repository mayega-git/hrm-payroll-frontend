import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { NewMissionForm } from "@/components/missions/new-mission-form";
import { hasPermission } from "@ksm/shared/server/permissions";
import { readSession } from "@ksm/shared/server/session";

export default async function NewMissionOrderPage({
  params,
}: PageProps<"/[locale]/mission-orders/new">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (!session) redirect("/login");
  if (!hasPermission(session, "hrm:mission:create")) {
    redirect("/mission-orders");
  }
  return <NewMissionForm />;
}
