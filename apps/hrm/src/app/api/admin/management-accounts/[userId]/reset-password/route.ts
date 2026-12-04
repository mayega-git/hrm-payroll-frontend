import "server-only";

import type { NextRequest } from "next/server";

import { ok } from "@ksm/shared/server/api-response";
import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import { adminResetUserPassword } from "@ksm/shared/server/ksm/modules/users";

/**
 * Regenerate the credentials of a management account and return the new temporary password,
 * once, for the super admin to hand over. Delegates to auth-core's tenant-scoped admin reset.
 */
export async function POST(
  _request: NextRequest,
  { params }: { params: Promise<{ userId: string }> },
) {
  const { userId } = await params;
  return requirePermissionRoute("tenant:admin", async (session) => {
    const data = await adminResetUserPassword(userId, session);
    return ok(data);
  });
}
