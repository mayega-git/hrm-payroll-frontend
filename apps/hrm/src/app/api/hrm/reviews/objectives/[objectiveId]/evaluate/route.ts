import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as reviewsApi from "@ksm/shared/server/ksm/modules/reviews";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ objectiveId: string }> },
) {
  const { objectiveId } = await params;
  return requirePermissionRoute("hrm:review:manage", async (session) => {
    const body = (await request.json()) as reviewsApi.EvaluateObjectiveRequest;
    const data = await reviewsApi.evaluateObjective(objectiveId, body, session);
    return Response.json({ ok: true, data });
  });
}
