import "server-only";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as employeesApi from "@ksm/shared/server/ksm/modules/employees";
import * as medicalApi from "@ksm/shared/server/ksm/modules/medical";
import { findMyEmployee } from "@ksm/shared/server/orchestration/find-my-employee";
import { isExpiringIn90Days, trialEndsThisMonth } from "@ksm/shared/lib/contract-alerts";
import { alertLevel } from "@ksm/shared/lib/medical-status";

/** Returns contract and medical compliance alerts for the manager's team. */
export async function GET() {
  return requirePermissionRoute("hrm:contract:read", async (session) => {
    const me = await findMyEmployee(session);
    if (!me)
      return Response.json({ ok: true, data: { contractAlerts: [], medicalAlerts: [] } });

    const all = await employeesApi.listEmployees(session);
    const team = all.filter((e) => e.managerId === me.id);
    const teamIds = new Set(team.map((e) => e.id));
    if (teamIds.size === 0)
      return Response.json({ ok: true, data: { contractAlerts: [], medicalAlerts: [] } });

    // Contracts expiring or in trial alert
    const contractsByEmployee = await Promise.all(
      team.map(async (emp) => {
        try {
          const contracts = await employeesApi.listContracts(emp.id, session);
          return contracts
            .filter((c) => isExpiringIn90Days(c) || trialEndsThisMonth(c))
            .map((c) => ({ ...c, employeeName: emp.actorDisplayName ?? null }));
        } catch {
          return [];
        }
      }),
    );
    const contractAlerts = contractsByEmployee.flat();

    // Medical fitness visits overdue or due soon
    const fitness = await medicalApi.listFitness(session);
    const medicalAlerts = fitness
      .filter((v) => teamIds.has(v.employeeId) && alertLevel(v.prochaineEcheance, 30) !== "OK")
      .map((v) => ({
        ...v,
        employeeName: team.find((e) => e.id === v.employeeId)?.actorDisplayName ?? null,
      }));

    return Response.json({ ok: true, data: { contractAlerts, medicalAlerts } });
  });
}
