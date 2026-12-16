import "server-only";

import type { NextRequest } from "next/server";
import { parseISO, startOfMonth, endOfMonth } from "date-fns";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as leavesApi from "@ksm/shared/server/ksm/modules/leaves";
import * as employeesApi from "@ksm/shared/server/ksm/modules/employees";
import { findMyEmployee } from "@ksm/shared/server/orchestration/find-my-employee";

/** Returns leaves for the current manager's direct reports, filtered to a month. */
export async function GET(request: NextRequest) {
  return requirePermissionRoute("hrm:leave:read", async (session) => {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get("month") ?? new Date().toISOString().slice(0, 7);
    const monthStart = startOfMonth(parseISO(`${month}-01`));
    const monthEnd = endOfMonth(monthStart);

    const me = await findMyEmployee(session);
    if (!me) return Response.json({ ok: true, data: [] });

    const all = await employeesApi.listEmployees(session);
    const teamIds = new Set(all.filter((e) => e.managerId === me.id).map((e) => e.id));
    if (teamIds.size === 0) return Response.json({ ok: true, data: [] });

    const orgLeaves = await leavesApi.listOrganizationLeaves(session);
    const teamLeaves = orgLeaves.filter((l) => {
      if (!teamIds.has(l.employeeId)) return false;
      try {
        const start = parseISO(l.dateDebut);
        const end = parseISO(l.dateFin);
        return start <= monthEnd && end >= monthStart;
      } catch {
        return false;
      }
    });
    return Response.json({ ok: true, data: teamLeaves });
  });
}
