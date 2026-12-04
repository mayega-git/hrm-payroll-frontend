import "server-only";

import type { NextRequest } from "next/server";

import { handleRoute } from "@ksm/shared/server/api-response";
import {
  buildSession,
  buildSessionFromContextual,
  decideAfterDiscover,
  enrichSessionWithActorName,
  logAuthEvent,
} from "@ksm/shared/server/auth-flow";
import { callKsm } from "@ksm/shared/server/ksm/client";
import * as authApi from "@ksm/shared/server/ksm/modules/auth";
import { ensureHrmSuperAdmin } from "@ksm/shared/server/orchestration/bootstrap-hrm-superadmin";
import { writeSession } from "@ksm/shared/server/session";

export async function POST(request: NextRequest) {
  return handleRoute(async () => {
    const body = (await request.json()) as { email?: string; password?: string };
    const principal = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");
    if (!principal || !password) {
      return Response.json(
        { ok: false, status: 400, errorCode: "VALIDATION_ERROR", message: "email and password are required" },
        { status: 400 },
      );
    }

    let discovery: Awaited<ReturnType<typeof authApi.discoverContexts>>;
    try {
      discovery = await authApi.discoverContexts({ principal, password });
      console.error("[DEBUG login] discoverContexts ok", JSON.stringify({ selectionToken: !!discovery.selectionToken, contextCount: discovery.contexts?.length }));
    } catch (err) {
      console.error("[DEBUG login] discoverContexts FAILED", err instanceof Error ? { message: err.message, stack: err.stack } : err);
      throw err;
    }
    const decision = decideAfterDiscover(discovery.selectionToken, discovery.contexts);

    if (decision.kind === "noAccess") {
      logAuthEvent("login_no_access", { principal });
      return Response.json(
        { ok: false, status: 403, errorCode: "NO_ACCESSIBLE_CONTEXT", message: "No accessible workspace found." },
        { status: 403 },
      );
    }

    if (decision.kind === "needsSelection") {
      logAuthEvent("login_needs_selection", { principal, contextCount: decision.contexts.length });
      return Response.json({
        ok: true,
        data: {
          step: "select_context" as const,
          selectionToken: decision.selectionToken,
          contexts: decision.contexts,
        },
      });
    }

    // Auto-select the single context
    const contextual = await authApi.selectContext({
      selectionToken: discovery.selectionToken,
      contextId: decision.contextId,
      organizationId: decision.organizationId,
    });

    const appSession = buildSessionFromContextual(contextual);
    // Fallback workspace resolution: the discovery payload only carries an
    // explicit organization when the user holds a business_actor_profile in
    // that org. For scoped-only users (e.g. EMPLOYEE in org X) we derive the
    // org(s) from the permission scopes (#ORGANIZATION:<uuid>).
    if (!appSession.workspace?.organizationId) {
      const orgIdsFromPerms = [...new Set(
        (appSession.user.permissions ?? [])
          .map((p) => /#ORGANIZATION:([0-9a-f-]{36})/.exec(p)?.[1])
          .filter((id): id is string => !!id),
      )];
      if (orgIdsFromPerms.length > 1) {
        logAuthEvent("login_multi_org_detected", { principal, orgCount: orgIdsFromPerms.length });
        let orgDetails: Array<{ organizationId: string; tenantId: string; organizationName?: string; organizationCode?: string }> =
          orgIdsFromPerms.map((id) => ({ organizationId: id, tenantId: appSession.user.tenantId }));
        try {
          const catalog = await callKsm<
            Array<{ id: string; shortName?: string; longName?: string; code?: string }>
          >("/api/organizations", {}, { session: appSession });
          const byId = new Map(catalog.map((o) => [o.id, o]));
          orgDetails = orgIdsFromPerms.map((id) => {
            const o = byId.get(id);
            return {
              organizationId: id,
              tenantId: appSession.user.tenantId,
              organizationName: o?.shortName ?? o?.longName ?? o?.code,
              organizationCode: o?.code,
            };
          });
        } catch {
          // Catalog unavailable -- org names will be missing but selection still works.
        }
        return Response.json({
          ok: true,
          data: {
            step: "select_context" as const,
            selectionToken: discovery.selectionToken,
            contexts: [{
              ...discovery.contexts[0]!,
              organizations: orgDetails,
            }],
          },
        });
      }
      if (orgIdsFromPerms.length === 1) {
        appSession.workspace = {
          tenantId: appSession.user.tenantId,
          organizationId: orgIdsFromPerms[0]!,
        };
      } else {
        try {
          const orgs = await callKsm<
            Array<{ id: string; shortName?: string; longName?: string; code?: string }>
          >("/api/organizations", {}, { session: appSession });
          const first = orgs[0];
          if (first?.id) {
            appSession.workspace = {
              tenantId: appSession.user.tenantId,
              organizationId: first.id,
              organizationName: first.shortName ?? first.longName ?? first.code,
            };
          }
        } catch {
          // Catalog not accessible — tenant-level user, no workspace.
        }
      }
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

    logAuthEvent("login_success", {
      userId: appSession.user.userId,
      tenantId: appSession.user.tenantId,
      organizationId: appSession.workspace?.organizationId,
      forcePasswordChange: appSession.forcePasswordChange,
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
