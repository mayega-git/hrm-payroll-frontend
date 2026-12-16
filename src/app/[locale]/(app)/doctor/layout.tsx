import { redirect } from "next/navigation";

import { entitledSlugs, roleHomePath } from "@ksm/shared/lib/roles";
import { readSession } from "@ksm/shared/server/session";

// Namespace guard: reachable by anyone entitled to the DOCTOR space.
export default async function Layout({ children }: LayoutProps<"/[locale]/doctor">) {
  const session = await readSession();
  if (!session) redirect("/login");
  if (!entitledSlugs(session.user.roles, session.user.permissions).includes("doctor"))
    redirect(roleHomePath(session.user.roles, session.user.permissions));
  return <>{children}</>;
}
