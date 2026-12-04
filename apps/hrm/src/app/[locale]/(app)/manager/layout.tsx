import * as React from "react";
import { redirect } from "next/navigation";

import { entitledSlugs, roleHomePath } from "@ksm/shared/lib/roles";
import { readSession } from "@ksm/shared/server/session";

// Namespace guard: reachable by anyone entitled to the Manager space.
export default async function Layout({ children }: { children: React.ReactNode }) {
  const session = await readSession();
  if (!session) redirect("/login");
  if (!entitledSlugs(session.user.roles, session.user.permissions).includes("manager"))
    redirect(roleHomePath(session.user.roles, session.user.permissions));
  return <>{children}</>;
}
