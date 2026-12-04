import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as loansApi from "@ksm/shared/server/ksm/modules/loans";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ loanId: string }> },
) {
  const { loanId } = await params;
  return requirePermissionRoute("hrm:loan:approve", async (session) => {
    const body = await request.json();
    const data = await loansApi.rejectLoan(loanId, body.motif ?? "", session);
    return Response.json({ ok: true, data });
  });
}
