import { setRequestLocale } from "next-intl/server";

import { EmployeeAccessList } from "@/components/admin/employee-access-list";

export default async function AdminEmployeesPage({ params }: PageProps<"/[locale]/admin/employees">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <EmployeeAccessList />;
}
