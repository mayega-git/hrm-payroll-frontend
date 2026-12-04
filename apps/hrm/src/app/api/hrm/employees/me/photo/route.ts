import "server-only";

import type { NextRequest } from "next/server";

import { authenticatedRoute } from "@ksm/shared/server/handlers";
import * as employeesApi from "@ksm/shared/server/ksm/modules/employees";

/** Self-service: the current user sets (or clears) the photo on their own employee record. */
export async function PUT(request: NextRequest) {
  return authenticatedRoute(async (session) => {
    const body = (await request.json()) as { fileId: string | null };
    const data = await employeesApi.setOwnEmployeePhoto(body.fileId ?? null, session);
    return Response.json({ ok: true, data });
  });
}
