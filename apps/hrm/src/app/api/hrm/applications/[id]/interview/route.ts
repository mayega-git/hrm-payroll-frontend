import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as recruitmentApi from "@ksm/shared/server/ksm/modules/recruitment";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return requirePermissionRoute("hrm:recruitment:manage", async (session) => {
    const data = await recruitmentApi.transitionApplication(id, "interview", session);
    return Response.json({ ok: true, data });
  });
}
