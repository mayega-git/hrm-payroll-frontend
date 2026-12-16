import "server-only";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as employeesApi from "@ksm/shared/server/ksm/modules/employees";
import { findMyEmployee } from "@ksm/shared/server/orchestration/find-my-employee";

/** Returns the list of employees directly managed by the current user. */
export async function GET() {
  return requirePermissionRoute("hrm:employee:read", async (session) => {
    const me = await findMyEmployee(session);
    if (!me) return Response.json({ ok: true, data: [] });
    const all = await employeesApi.listEmployees(session);
    const team = all.filter((e) => e.managerId === me.id);
    return Response.json({ ok: true, data: team });
  });
}
