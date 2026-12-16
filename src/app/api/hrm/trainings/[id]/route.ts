import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as trainingsApi from "@ksm/shared/server/ksm/modules/trainings";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return requirePermissionRoute("hrm:training:read", async (session) => {
    const data = await trainingsApi.getTraining(id, session);
    return Response.json({ ok: true, data });
  });
}
