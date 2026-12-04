import { setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";

import { ChangePasswordForm } from "@ksm/shared/components/auth/change-password-form";
import { canSelfServicePassword } from "@ksm/shared/lib/roles";
import { readSession } from "@ksm/shared/server/session";

export default async function ChangePasswordPage({
  params,
}: PageProps<"/[locale]/change-password">) {
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await readSession();
  if (!session) {
    redirect("/login");
  }
  if (session.forcePasswordChange) {
    redirect("/dashboard");
  }
  // Self-service change is for employee accounts only; management credentials are reset by the
  // organisation's super admin. Non-employees are sent to their profile.
  if (!canSelfServicePassword(session.user.roles, session.user.permissions)) {
    redirect("/profile");
  }

  return <ChangePasswordForm forced={false} />;
}
