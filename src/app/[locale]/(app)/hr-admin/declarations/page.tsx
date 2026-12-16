import { redirect } from "next/navigation";
import { setRequestLocale } from "next-intl/server";

import { DeclarationsQueue } from "@/components/declarations/declarations-queue";
import { hasPermission } from "@ksm/shared/server/permissions";
import { readSession } from "@ksm/shared/server/session";

export default async function Page({ params }: PageProps<"/[locale]/hr-admin/declarations">) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await readSession();
  if (!session) redirect("/login");
  if (!hasPermission(session, "hrm:declaration:read")) redirect("/hr-admin/dashboard");
  return <DeclarationsQueue />;
}
