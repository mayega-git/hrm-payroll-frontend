import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { NewBudgetForm } from "@/components/budget/new-budget-form";
import { hasPermission } from "@ksm/shared/server/permissions";
import { readSession } from "@ksm/shared/server/session";

export default async function NewBudgetPage({
  params,
}: PageProps<"/[locale]/training-budgets/new">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (!session) redirect("/login");
  if (!hasPermission(session, "hrm:budget:create")) redirect("/training-budgets");
  return <NewBudgetForm />;
}
