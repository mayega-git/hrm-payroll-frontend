import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as skillsApi from "@ksm/shared/server/ksm/modules/skills";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ employeeId: string }> },
) {
  const { employeeId } = await params;
  return requirePermissionRoute("hrm:training:read", async (session) => {
    const data = await skillsApi.listEmployeeEnrollments(employeeId, session);
    return Response.json({ ok: true, data });
  });
}
