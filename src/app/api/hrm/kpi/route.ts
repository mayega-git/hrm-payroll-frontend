import "server-only";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as kpiApi from "@ksm/shared/server/ksm/modules/kpi";

export async function GET() {
  return requirePermissionRoute("hrm:kpi:read", async (session) => {
    const data = await kpiApi.listKpiSnapshots(session);
    return Response.json({ ok: true, data });
  });
}

export async function POST(request: Request) {
  return requirePermissionRoute("hrm:kpi:create", async (session) => {
    const body = (await request.json()) as kpiApi.CreateRhKpiSnapshotRequest;
    const data = await kpiApi.createKpiSnapshot(session, body);
    return Response.json({ ok: true, data });
  });
}
