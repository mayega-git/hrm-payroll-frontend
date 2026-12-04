import "server-only";

import type { NextRequest } from "next/server";

import { serverEnv } from "@ksm/shared/env";
import { hasPermission } from "@ksm/shared/server/permissions";
import { readSession } from "@ksm/shared/server/session";

/**
 * Streams the visit's fitness certificate (fiche d'aptitude) PDF from hrm-core.
 *
 * Open to occupational health (`hrm:medical:read`) and to HR (`hrm:medical:fitness`): the sheet
 * carries the fitness conclusion and the work restrictions, never the diagnosis. The binary is
 * proxied rather than JSON-wrapped, so the browser can render it inline.
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const session = await readSession();
  if (!session) {
    return Response.json(
      { ok: false, status: 401, errorCode: "UNAUTHORIZED", message: "Not authenticated" },
      { status: 401 },
    );
  }
  if (!hasPermission(session, "hrm:medical:read") && !hasPermission(session, "hrm:medical:fitness")) {
    return Response.json(
      { ok: false, status: 403, errorCode: "FORBIDDEN", message: "Permission denied" },
      { status: 403 },
    );
  }
  if (!serverEnv) {
    return new Response("server-only env not loaded", { status: 500 });
  }

  const upstream = await fetch(
    `${serverEnv.KSM_BASE_URL}/api/v1/hrm/medical/visits/${id}/fitness-certificate`,
    {
      headers: {
        "X-Client-Id": serverEnv.KSM_CLIENT_ID,
        "X-Api-Key": serverEnv.KSM_API_KEY,
        Authorization: `Bearer ${session.accessToken}`,
        "X-Tenant-Id": session.user.tenantId,
        ...(session.workspace?.organizationId
          ? { "X-Organization-Id": session.workspace.organizationId }
          : {}),
      },
      cache: "no-store",
    },
  );
  if (!upstream.ok) {
    return new Response(`Upstream ${upstream.status}`, { status: upstream.status });
  }
  const headers = new Headers();
  headers.set("content-type", upstream.headers.get("content-type") ?? "application/pdf");
  const disposition = upstream.headers.get("content-disposition");
  if (disposition) headers.set("content-disposition", disposition);
  return new Response(upstream.body, { status: 200, headers });
}
