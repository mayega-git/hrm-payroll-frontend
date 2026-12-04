import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { EmployeeCreateForm } from "@/components/employees/employee-create-form";
import { hasPermission } from "@ksm/shared/server/permissions";
import { readSession } from "@ksm/shared/server/session";

export default async function NewEmployeePage({ params }: PageProps<"/[locale]/employees/new">) {
  const { locale } = await params;
  setRequestLocale(locale);

  // Only HR can create employees — a read-only viewer (e.g. the occupational physician)
  // must not reach the creation form.
  const session = await readSession();
  if (!session) redirect("/login");
  if (!hasPermission(session, "hrm:employee:create")) redirect("/employees");

  return <EmployeeCreateForm />;
}
