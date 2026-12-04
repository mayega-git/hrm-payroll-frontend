import "server-only";

import type { NextRequest } from "next/server";

import { handleRoute } from "@ksm/shared/server/api-response";
import { buildSessionFromContextual, enrichSessionWithActorName, logAuthEvent } from "@ksm/shared/server/auth-flow";
import * as authApi from "@ksm/shared/server/ksm/modules/auth";
import { ensureHrmSuperAdmin } from "@ksm/shared/server/orchestration/bootstrap-hrm-superadmin";
import { writeSession } from "@ksm/shared/server/session";

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const body = (await request.json()) as {
      selectionToken?: string;
      contextId?: string;
      organizationId?: string;
    };
    const selectionToken = String(body.selectionToken ?? "");
    const contextId = String(body.contextId ?? "");
    if (!selectionToken || !contextId) {
      return Response.json(
        { ok: false, status: 400, errorCode: "VALIDATION_ERROR", message: "selectionToken and contextId are required" },
        { status: 400 },
      );
    }

    const clientOrgId = body.organizationId ? String(body.organizationId) : undefined;
    const contextual = await authApi.selectContext({
      selectionToken,
      contextId,
    });
    const appSession = buildSessionFromContextual(contextual);
    if (clientOrgId && !appSession.workspace?.organizationId) {
      appSession.workspace = {
        tenantId: appSession.user.tenantId,
        organizationId: clientOrgId,
      };
    }
    await enrichSessionWithActorName(appSession);
    // First-access HRM bootstrap: provision default role templates and promote a
    // tenant admin (OWNER) to HRM SuperAdmin. Best-effort, mutates the session
    // flag in place; must run before writeSession so the flag is persisted.
    const bootstrap = await ensureHrmSuperAdmin(appSession);
    await writeSession(appSession);

    if (bootstrap.ran) {
      logAuthEvent("hrm_bootstrap", {
        userId: appSession.user.userId,
        tenantId: appSession.user.tenantId,
        rolesProvisioned: bootstrap.rolesProvisioned,
        assignedSuperAdmin: bootstrap.assignedSuperAdmin,
        needsReconnect: bootstrap.needsReconnect,
      });
    }

    logAuthEvent("context_selected", {
      userId: appSession.user.userId,
      tenantId: appSession.user.tenantId,
      organizationId: appSession.workspace?.organizationId,
    });

    return Response.json({
      ok: true,
      data: {
        step: appSession.forcePasswordChange ? ("change_password" as const) : ("authenticated" as const),
        user: appSession.user,
        workspace: appSession.workspace,
        forcePasswordChange: appSession.forcePasswordChange,
      },
    });
  });
}
