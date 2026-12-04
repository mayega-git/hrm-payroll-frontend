import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as timesheetsApi from "@ksm/shared/server/ksm/modules/timesheets";

export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ timesheetId: string }> },
) {
  const { timesheetId } = await params;
  return requirePermissionRoute("hrm:timesheet:validate", async (session) => {
    const data = await timesheetsApi.validateTimesheet(timesheetId, session);
    return Response.json({ ok: true, data });
  });
}
