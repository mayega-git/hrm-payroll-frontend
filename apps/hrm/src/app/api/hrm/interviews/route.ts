import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as recruitmentApi from "@ksm/shared/server/ksm/modules/recruitment";

export async function POST(request: NextRequest) {
  return requirePermissionRoute("hrm:recruitment:manage", async (session) => {
    const body = (await request.json()) as recruitmentApi.ScheduleInterviewRequest;
    const data = await recruitmentApi.scheduleInterview(body, session);
    return Response.json({ ok: true, data }, { status: 201 });
  });
}
