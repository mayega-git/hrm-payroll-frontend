import "server-only";

import type { NextRequest } from "next/server";

import {
  isManagementFunctionCode,
  MANAGEMENT_FUNCTION_CODES,
  ROLE_CODE_TO_SLUG,
} from "@ksm/shared/lib/roles";
import { fail, ok } from "@ksm/shared/server/api-response";
import { EXCLUSIVE_FUNCTION_CODES, holdersByRole } from "@ksm/shared/server/admin/exclusive-roles";
import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as adminApi from "@ksm/shared/server/ksm/modules/admin";
import type { AdministrationRole } from "@ksm/shared/server/ksm/modules/admin";

export async function GET() {
  return requirePermissionRoute(
    ["administration:roles:read", "administration:roles:write"],
    async (session) => {
      const [roles, users] = await Promise.all([
        adminApi.listRoles(session),
        adminApi.listTenantUsers(session),
      ]);

      const functionRoles = roles.filter((r) => isManagementFunctionCode(r.code));
      const order: readonly string[] = MANAGEMENT_FUNCTION_CODES;
      const roleIds = new Set(functionRoles.map((r) => r.id));
      const holders = await holdersByRole(users, roleIds, session);

      const functions = functionRoles
        .map((r) => ({
          code: r.code,
          roleId: r.id,
          roleName: r.name,
          scopeType: r.scopeType,
          slug: ROLE_CODE_TO_SLUG[r.code] ?? null,
          permissionCount: r.permissions.length,
          permissions: r.permissions,
          holders: holders.get(r.id) ?? [],
          multiple: !EXCLUSIVE_FUNCTION_CODES.includes(r.code),
        }))
        .sort((a, b) => order.indexOf(a.code) - order.indexOf(b.code));

      const accounts = users
        .map((u) => ({
          id: u.id,
          username: u.username,
          email: u.email,
          status: u.status,
        }))
        .sort((a, b) => a.username.localeCompare(b.username));

      return ok({ functions, accounts });
    },
  );
}

/**
 * Assign (or vacate) a management function.
 * Single-holder function: the role is first revoked from every other holder, then
 * granted to the target; `userId: null` leaves it unassigned.
 * Multi-holder function: `userId` adds a holder, `revokeUserId` removes one.
 */
export async function POST(request: NextRequest) {
  return requirePermissionRoute("administration:roles:write", async (session) => {
    const body = (await request.json()) as {
      roleId?: string;
      userId?: string | null;
      revokeUserId?: string;
    };
    const roleId = body.roleId;
    const userId = body.userId ?? null;

    if (!roleId) {
      return fail(400, "BAD_REQUEST", "roleId is required");
    }

    const [roles, users] = await Promise.all([
      adminApi.listRoles(session),
      adminApi.listTenantUsers(session),
    ]);
    const role: AdministrationRole | undefined = roles.find((r) => r.id === roleId);
    if (!role) {
      return fail(404, "NOT_FOUND", "Unknown role");
    }

    const holders = (await holdersByRole(users, new Set([roleId]), session)).get(roleId) ?? [];

    // Already assigned to the requested account → nothing to do.
    const already = userId ? holders.find((h) => h.userId === userId) : undefined;

    // Single-holder: revoke everyone but the target. Multi-holder: only the one asked for.
    const single = EXCLUSIVE_FUNCTION_CODES.includes(role.code);
    await Promise.all(
      holders
        .filter((h) => (single ? h.userId !== userId : h.userId === body.revokeUserId))
        .map((h) => adminApi.revokeRole(h.userId, h.assignmentId, session)),
    );

    if (userId && !already) {
      await adminApi.assignRole(
        userId,
        { roleId, scope: role.scopeType, scopeType: role.scopeType },
        session,
      );
    }

    return ok({ ok: true });
  });
}
