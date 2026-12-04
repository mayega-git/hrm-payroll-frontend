import "server-only";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as medicalApi from "@ksm/shared/server/ksm/modules/medical";

export async function GET() {
  return requirePermissionRoute("hrm:medical:fitness", async (session) => {
    const data = await medicalApi.listFitness(session);
    return Response.json({ ok: true, data });
  });
}
