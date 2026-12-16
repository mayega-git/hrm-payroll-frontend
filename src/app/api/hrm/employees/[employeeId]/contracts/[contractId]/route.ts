import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as employeesApi from "@ksm/shared/server/ksm/modules/employees";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ employeeId: string; contractId: string }> },
) {
  const { employeeId, contractId } = await params;
  return requirePermissionRoute("hrm:contract:read", async (session) => {
    const data = await employeesApi.getContract(employeeId, contractId, session);
    return Response.json({ ok: true, data });
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ employeeId: string; contractId: string }> },
) {
  const { employeeId, contractId } = await params;
  return requirePermissionRoute("hrm:contract:update", async (session) => {
    const body = (await request.json()) as employeesApi.UpdateContractRequest;
    const data = await employeesApi.updateContract(employeeId, contractId, body, session);
    return Response.json({ ok: true, data });
  });
}
