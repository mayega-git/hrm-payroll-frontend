import "server-only";

import { isManagementFunctionCode } from "@ksm/shared/lib/roles";
import { holdersByRole } from "@ksm/shared/server/admin/exclusive-roles";
import { ok } from "@ksm/shared/server/api-response";
import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as adminApi from "@ksm/shared/server/ksm/modules/admin";

/**
 * A "compte de gestion" — a NON-employee account that holds one of the privileged
 * management functions (AdminRH, Gestionnaire de paie). These are the accounts the
 * super admin provisions and whose credentials they transmit manually. Employee
 * accounts (created by the AdminRH) are intentionally excluded.
 */
export type ManagementAccount = {
  id: string;
  username: string;
  email: string;
  status: string;
  forcePasswordChange: boolean;
  createdAt: string;
  functions: Array<{ roleId: string; code: string; name: string }>;
};

/**
 * List the organisation's management accounts. There is no KSM endpoint to list
 * accounts by role, so we resolve the management role ids, fan out over the tenant
 * users to find their holders (shared {@link holdersByRole}), then join back to the
 * full user record to surface status + credential state.
 */
export async function GET() {
  return requirePermissionRoute(
    ["administration:roles:read", "administration:roles:write"],
    async (session) => {
      const [roles, users] = await Promise.all([
        adminApi.listRoles(session),
        adminApi.listTenantUsers(session),
      ]);

      const managementRoles = roles.filter((r) => isManagementFunctionCode(r.code));
      const holders = await holdersByRole(
        users,
        new Set(managementRoles.map((r) => r.id)),
        session,
      );
      const usersById = new Map(users.map((u) => [u.id, u]));

      const byUser = new Map<string, ManagementAccount>();
      for (const role of managementRoles) {
        for (const holder of holders.get(role.id) ?? []) {
          const user = usersById.get(holder.userId);
          if (!user) continue;
          const existing = byUser.get(user.id);
          const fn = { roleId: role.id, code: role.code, name: role.name };
          if (existing) {
            existing.functions.push(fn);
          } else {
            byUser.set(user.id, {
              id: user.id,
              username: user.username,
              email: user.email,
              status: user.status,
              forcePasswordChange: user.forcePasswordChange,
              createdAt: user.createdAt,
              functions: [fn],
            });
          }
        }
      }

      const data = [...byUser.values()].sort((a, b) => a.username.localeCompare(b.username));
      return ok(data);
    },
  );
}
