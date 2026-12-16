import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

import { EmployeesList } from "@/components/employees/employees-list";
import { hasPermission } from "@ksm/shared/server/permissions";
import { readSession } from "@ksm/shared/server/session";

export default async function Page({ params }: PageProps<"/[locale]/employee/employees">) {
  const { locale } = await params;
  setRequestLocale(locale);
  // Confidentiality guard: a plain employee must never see the company roster.
  // The /employee/* namespace is shared with privileged roles for self-service,
  // so the layout can't enforce this at its level.
  const session = await readSession();
  if (!session) redirect("/login");
  if (!hasPermission(session, "hrm:employee:read")) redirect("/employee/dashboard");
  return <EmployeesList />;
}
