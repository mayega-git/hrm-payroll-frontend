import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as trainingsApi from "@ksm/shared/server/ksm/modules/trainings";

/** HR Admin rejects a pending training request. */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ requestId: string }> },
) {
  const { requestId } = await params;
  return requirePermissionRoute("hrm:training:manage", async (session) => {
    const body = (await request.json()) as { reason?: string };
    const data = await trainingsApi.rejectTrainingRequest(requestId, body.reason ?? "", session);
    return Response.json({ ok: true, data });
  });
}
