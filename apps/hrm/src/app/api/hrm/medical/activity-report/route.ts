import "server-only";

import type { NextRequest } from "next/server";

import { serverEnv } from "@ksm/shared/env";
import { hasPermission } from "@ksm/shared/server/permissions";
import { readSession } from "@ksm/shared/server/session";

/**
 * Streams the occupational physician's annual activity report (PDF) from hrm-core.
 *
 * Aggregate figures only, no worker's name — but it is the physician's own document to sign,
 * so it stays behind `hrm:medical:read`.
 */
export async function GET(request: NextRequest) {
  const year = Number(request.nextUrl.searchParams.get("year"));
  if (!Number.isInteger(year) || year < 1900 || year > 2200) {
    return Response.json(
      { ok: false, status: 400, errorCode: "BAD_REQUEST", message: "Invalid year" },
      { status: 400 },
    );
  }
  const session = await readSession();
  if (!session) {
    return Response.json(
      { ok: false, status: 401, errorCode: "UNAUTHORIZED", message: "Not authenticated" },
      { status: 401 },
    );
  }
  if (!hasPermission(session, "hrm:medical:read")) {
    return Response.json(
      { ok: false, status: 403, errorCode: "FORBIDDEN", message: "Permission denied" },
      { status: 403 },
    );
  }
  if (!serverEnv) {
    return new Response("server-only env not loaded", { status: 500 });
  }

  const upstream = await fetch(
    `${serverEnv.KSM_BASE_URL}/api/v1/hrm/medical/activity-report?year=${year}`,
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
