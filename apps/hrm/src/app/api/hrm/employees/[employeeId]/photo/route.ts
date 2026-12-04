import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as employeesApi from "@ksm/shared/server/ksm/modules/employees";

/** HR-admin: set (or clear) a given employee's profile photo. */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ employeeId: string }> },
) {
  const { employeeId } = await params;
  return requirePermissionRoute("hrm:employee:update", async (session) => {
    const body = (await request.json()) as { fileId: string | null };
    const data = await employeesApi.setEmployeePhoto(employeeId, body.fileId ?? null, session);
    return Response.json({ ok: true, data });
  });
}
