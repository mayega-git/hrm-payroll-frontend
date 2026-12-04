import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as missionsApi from "@ksm/shared/server/ksm/modules/missions";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ missionOrderId: string }> },
) {
  const { missionOrderId } = await params;
  return requirePermissionRoute("hrm:mission:manage", async (session) => {
    const data = await missionsApi.completeMissionOrder(missionOrderId, session);
    return Response.json({ ok: true, data });
  });
}
