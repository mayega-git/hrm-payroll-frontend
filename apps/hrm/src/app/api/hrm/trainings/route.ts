import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import {
  createTrainingWithParticipants,
  type CreateTrainingInput,
} from "@ksm/shared/server/orchestration/create-training";
import * as trainingsApi from "@ksm/shared/server/ksm/modules/trainings";

export async function GET(request: NextRequest) {
  return requirePermissionRoute("hrm:training:read", async (session) => {
    const orgId = request.nextUrl.searchParams.get("organizationId") ?? undefined;
    const data = await trainingsApi.listTrainings(session, orgId);
    return Response.json({ ok: true, data });
  });
}

export async function POST(request: NextRequest) {
  return requirePermissionRoute("hrm:training:create", async (session) => {
    const body = (await request.json()) as CreateTrainingInput;
    const { training, participants } = await createTrainingWithParticipants(body, session);
    return Response.json({ ok: true, data: training, participants }, { status: 201 });
  });
}
