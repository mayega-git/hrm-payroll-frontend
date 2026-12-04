import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as medicalApi from "@ksm/shared/server/ksm/modules/medical";

export async function GET() {
  return requirePermissionRoute("hrm:medical:read", async (session) => {
    const data = await medicalApi.listConvocations(session);
    return Response.json({ ok: true, data });
  });
}

export async function POST(request: NextRequest) {
  return requirePermissionRoute("hrm:medical:create", async (session) => {
    const body = (await request.json()) as medicalApi.CreateMedicalConvocationRequest;
    const data = await medicalApi.createConvocation(body, session);
    return Response.json({ ok: true, data }, { status: 201 });
  });
}
