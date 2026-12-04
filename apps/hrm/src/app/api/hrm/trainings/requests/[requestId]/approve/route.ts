import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as trainingsApi from "@ksm/shared/server/ksm/modules/trainings";

/** HR Admin approves a pending training request. */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ requestId: string }> },
) {
  const { requestId } = await params;
  return requirePermissionRoute("hrm:training:manage", async (session) => {
    const data = await trainingsApi.approveTrainingRequest(requestId, session);
    return Response.json({ ok: true, data });
  });
}
