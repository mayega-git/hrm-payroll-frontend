import "server-only";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as medicalApi from "@ksm/shared/server/ksm/modules/medical";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return requirePermissionRoute("hrm:medical:create", async (session) => {
    const data = await medicalApi.cancelConvocation(id, session);
    return Response.json({ ok: true, data });
  });
}
