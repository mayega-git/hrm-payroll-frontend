import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as reviewsApi from "@ksm/shared/server/ksm/modules/reviews";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  return requirePermissionRoute("hrm:review:manage", async (session) => {
    const data = await reviewsApi.acknowledgeReview(id, session);
    return Response.json({ ok: true, data });
  });
}
