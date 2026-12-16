import "server-only";

import type { NextRequest } from "next/server";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import { callKsm } from "@ksm/shared/server/ksm/client";

type Body = { email: string; locale?: "fr" | "en" };

type BackendResult = {
  userId: string;
  username: string;
  loginEmail: string;
  recoveryEmail: string;
};

/**
 * Thin BFF relay to the new backend endpoint
 * `POST /api/v1/hrm/employees/{employeeId}/provision-login`.
 * The backend (hrm-core) registers the user via auth-core in-process and
 * emits an `EMPLOYEE_CREDENTIALS_ISSUED` business event; notification-core
 * consumes it and delivers the welcome mail — no NOTIFICATION entitlement
 * required on the frontend client.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ employeeId: string }> },
) {
  return requirePermissionRoute("hrm:employee:create", async (session) => {
    const { employeeId } = await params;
    const body = (await request.json()) as Body;
    if (!body?.email?.trim()) {
      return Response.json(
        { ok: false, status: 400, errorCode: "VALIDATION_ERROR", message: "email is required" },
        { status: 400 },
      );
    }
    const result = await callKsm<BackendResult>(
      `/api/v1/hrm/employees/${employeeId}/provision-login`,
      {
        method: "POST",
        body: { email: body.email.trim(), locale: body.locale ?? "fr" },
      },
      { session },
    );
    return Response.json({ ok: true, data: result }, { status: 201 });
  });
}
