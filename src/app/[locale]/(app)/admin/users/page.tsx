import { setRequestLocale } from "next-intl/server";

import { ManagementAccountsList } from "@/components/admin/management-accounts-list";

export default async function AdminUsersPage({ params }: PageProps<"/[locale]/admin/users">) {
  const { locale } = await params;
  setRequestLocale(locale);
  return <ManagementAccountsList />;
}
