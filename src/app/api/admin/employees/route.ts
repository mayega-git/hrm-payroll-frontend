import "server-only";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import { listTenantUsers } from "@ksm/shared/server/ksm/modules/admin";
import { listEmployees } from "@ksm/shared/server/ksm/modules/employees";

/**
 * Admin-only listing of the tenant's employees enriched with a `hasLogin` flag,
 * so the SuperAdmin can tell which fiches still need a login provisioned.
 */
export async function GET() {
  return requirePermissionRoute("tenant:admin", async (session) => {
    const [employees, users] = await Promise.all([
      listEmployees(session),
      listTenantUsers(session),
    ]);
    const actorIdsWithLogin = new Set(users.map((u) => u.actorId));
    const data = employees.map((e) => ({
      id: e.id,
      matricule: e.matricule,
      displayName: e.actorDisplayName ?? "",
      actorId: e.actorId,
      status: e.status,
      hasLogin: actorIdsWithLogin.has(e.actorId),
    }));
    return Response.json({ ok: true, data });
  });
}
