import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { NewExpenseForm } from "@/components/expenses/new-expense-form";
import { hasPermission } from "@ksm/shared/server/permissions";
import { readSession } from "@ksm/shared/server/session";

export default async function NewExpensePage({
  params,
  searchParams,
}: PageProps<"/[locale]/expenses/new">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (!session) redirect("/login");
  if (!hasPermission(session, "hrm:expense:create")) {
    redirect("/expenses");
  }

  const { missionOrderId } = await searchParams;
  const initialMissionOrderId = typeof missionOrderId === "string" ? missionOrderId : undefined;
  return <NewExpenseForm initialMissionOrderId={initialMissionOrderId} />;
}
