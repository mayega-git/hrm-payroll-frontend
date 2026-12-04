import "server-only";

import type { NextRequest } from "next/server";

import { authenticatedRoute } from "@ksm/shared/server/handlers";
import * as payrollApi from "@ksm/shared/server/ksm/modules/payroll";

/** Employee self-service: generate & download the caller's own signed payslip PDF (finalized cycles). */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ entryId: string }> },
) {
  const { entryId } = await params;
  return authenticatedRoute(async (session) => {
    const data = await payrollApi.generateMyPayslipDocument(entryId, session);
    return Response.json({ ok: true, data }, { status: 201 });
  });
}
