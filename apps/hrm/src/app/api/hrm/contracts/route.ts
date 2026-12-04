import "server-only";

import { requirePermissionRoute } from "@ksm/shared/server/handlers";
import * as employeesApi from "@ksm/shared/server/ksm/modules/employees";
import type { ContractResponse } from "@ksm/shared/server/ksm/modules/employees";
import { addDays, isExpiringIn90Days, trialEndsThisMonth } from "@ksm/shared/lib/contract-alerts";

/* ── Helpers ─────────────────────────────────────────────────────────── */

function isInTrialPeriod(c: ContractResponse): boolean {
  if (!c.periodeEssai || c.status !== "ACTIVE") return false;
  return addDays(c.dateDebut, c.periodeEssai) > new Date();
}

/* ── GET /api/hrm/contracts ──────────────────────────────────────────── */

export async function GET() {
  return requirePermissionRoute("hrm:contract:read", async (session) => {
    // 1. Fetch all employees of the organisation
    const employees = await employeesApi.listEmployees(session);

    // 2. Fetch each employee's contracts in parallel
    const contractsByEmployee = await Promise.all(
      employees.map(async (emp) => {
        try {
          const contracts = await employeesApi.listContracts(emp.id, session);
          return contracts.map((c) => ({
            ...c,
            employeeMatricule: emp.matricule,
            employeeDisplayName: emp.actorDisplayName ?? null,
          }));
        } catch {
          return [];
        }
      }),
    );

    const contracts = contractsByEmployee.flat();

    // 3. Compute aggregate stats
    const total = contracts.length;
    const active = contracts.filter((c) => c.status === "ACTIVE").length;
    const trialing = contracts.filter(isInTrialPeriod).length;
    const expiringIn90Days = contracts.filter(isExpiringIn90Days).length;
    const cdi = contracts.filter((c) => c.type === "CDI").length;
    const cdd = contracts.filter((c) => c.type === "CDD").length;
    const stage = contracts.filter((c) => c.type === "STAGE").length;
    const interim = contracts.filter((c) => c.type === "INTERIM").length;

    const trialAlerts = contracts.filter(trialEndsThisMonth).map((c) => ({
      employeeId: c.employeeId,
      employeeDisplayName: c.employeeDisplayName,
      trialEnd: addDays(c.dateDebut, c.periodeEssai!).toISOString().slice(0, 10),
    }));

    return Response.json({
      ok: true,
      data: {
        contracts,
        stats: {
          total,
          active,
          trialing,
          expiringIn90Days,
          cdi,
          cdd,
          stage,
          interim,
          totalEmployees: employees.length,
        },
        trialAlerts,
      },
    });
  });
}
