import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as reviewsApi from "@ksm/shared/server/ksm/modules/reviews";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return requirePermissionRoute("hrm:review:read", async (session) => {
    const data = await reviewsApi.listObjectives(id, session);
    return Response.json({ ok: true, data });
  });
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return requirePermissionRoute("hrm:review:manage", async (session) => {
    const body = (await request.json()) as reviewsApi.AddObjectiveRequest;
    const data = await reviewsApi.addObjective(id, body, session);
    return Response.json({ ok: true, data }, { status: 201 });
  });
}
