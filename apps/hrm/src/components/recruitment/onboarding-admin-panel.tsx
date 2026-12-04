"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { apiFetch, BffApiError } from "@ksm/shared/lib/api-client";
import type { EmployeeResponse } from "@ksm/shared/server/ksm/modules/employees";
import { OnboardingTasks } from "./onboarding-tasks";

export function OnboardingAdminPanel() {
  const t = useTranslations("recruitment");
  const [selectedId, setSelectedId] = React.useState<string>("");

  const employeesQuery = useQuery({
    queryKey: ["hrm", "employees", "list"],
    queryFn: () => apiFetch<EmployeeResponse[]>("/api/hrm/employees"),
  });

  const employees = employeesQuery.data ?? [];

  if (employeesQuery.isLoading) {
    return (
      <div className="grid place-items-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
      </div>
    );
  }

  if (employeesQuery.error) {
    return (
      <div className="rounded-[20px] border border-line bg-white p-10 text-center text-ink-3">
        {employeesQuery.error instanceof BffApiError
          ? employeesQuery.error.message
          : t("onboarding.loadError")}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardContent padding="lg">
          <label
            htmlFor="onboarding-employee-select"
            className="mb-2 block text-[13px] font-semibold text-ink"
          >
            {t("onboarding.selectEmployee")}
          </label>
          <select
            id="onboarding-employee-select"
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full rounded-[11px] border border-line bg-white px-3.5 py-[11px] text-[13.5px] text-ink shadow-xs-brand outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-500/12"
          >
            <option value="">— {t("onboarding.chooseEmployee")} —</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.matricule}
                {emp.actorDisplayName ? ` · ${emp.actorDisplayName}` : ""}
              </option>
            ))}
          </select>
        </CardContent>
      </Card>

      {selectedId && <OnboardingTasks employeeId={selectedId} />}
    </div>
  );
}
