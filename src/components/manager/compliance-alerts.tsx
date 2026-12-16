"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Badge } from "@ksm/shared/components/ui/badge";
import { Card } from "@ksm/shared/components/ui/card";
import { apiFetch } from "@ksm/shared/lib/api-client";
import { alertLevel, alertTone } from "@ksm/shared/lib/medical-status";
import { formatDate } from "@ksm/shared/lib/format";
import type { ContractResponse } from "@ksm/shared/server/ksm/modules/employees";
import type { MedicalFitnessResponse } from "@ksm/shared/server/ksm/modules/medical";

type EnrichedContract = ContractResponse & { employeeName: string | null };
type EnrichedFitness = MedicalFitnessResponse & { employeeName: string | null };

type ComplianceData = {
  contractAlerts: EnrichedContract[];
  medicalAlerts: EnrichedFitness[];
};

export function ComplianceAlerts() {
  const t = useTranslations("manager");
  const locale = useLocale() as "fr" | "en";

  const { data, isLoading } = useQuery({
    queryKey: ["hrm", "team", "compliance"],
    queryFn: () => apiFetch<ComplianceData>("/api/hrm/team/compliance"),
  });

  const contracts = data?.contractAlerts ?? [];
  const medical = data?.medicalAlerts ?? [];

  const [now] = useState(() => Date.now());

  if (isLoading) {
    return (
      <div className="grid place-items-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
      </div>
    );
  }

  function daysUntil(dateStr: string): number {
    return Math.ceil((new Date(dateStr).getTime() - now) / 86_400_000);
  }

  return (
    <>
      <PageHeader title={t("compliance.title")} />

      {/* Contracts section */}
      <div className="mb-3 text-[13px] font-bold tracking-tight text-ink">
        {t("compliance.contracts")}
      </div>
      <Card className="mb-6">
        {contracts.length === 0 ? (
          <div className="px-5 py-8 text-center text-[13px] text-ink-3">
            {t("compliance.emptyContracts")}
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-bg-dim">
                {["employee", "type", "endDate", "daysLeft", "status"].map((k) => (
                  <th
                    key={k}
                    className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-3"
                  >
                    {t(`compliance.${k}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {contracts.map((c) => {
                const days = c.dateFin ? daysUntil(c.dateFin) : null;
                const level = c.dateFin ? alertLevel(c.dateFin, 90) : "DUE_SOON";
                return (
                  <tr key={c.id} className="border-t border-line-soft">
                    <td className="px-4 py-2.5 text-[13px] font-medium text-ink">
                      {c.employeeName ?? c.employeeId.slice(0, 8)}
                    </td>
                    <td className="px-4 py-2.5 text-[13px] text-ink">{c.type}</td>
                    <td className="px-4 py-2.5 font-mono-tabular text-[13px] text-ink">
                      {c.dateFin ? formatDate(c.dateFin, { locale }) : "—"}
                    </td>
                    <td className="px-4 py-2.5 font-mono-tabular text-[13px] text-ink">
                      {days != null ? days : "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={alertTone(level)}>
                        {level === "OVERDUE" ? t("compliance.overdue") : t("compliance.dueSoon")}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>

      {/* Medical section */}
      <div className="mb-3 text-[13px] font-bold tracking-tight text-ink">
        {t("compliance.medical")}
      </div>
      <Card>
        {medical.length === 0 ? (
          <div className="px-5 py-8 text-center text-[13px] text-ink-3">
            {t("compliance.emptyMedical")}
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-bg-dim">
                {["employee", "lastVisit", "nextCheckDate", "status"].map((k) => (
                  <th
                    key={k}
                    className="px-4 py-2.5 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-3"
                  >
                    {t(`compliance.${k}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {medical.map((v) => {
                const level = alertLevel(v.prochaineEcheance, 30);
                return (
                  <tr key={v.id} className="border-t border-line-soft">
                    <td className="px-4 py-2.5 text-[13px] font-medium text-ink">
                      {v.employeeName ?? v.employeeId.slice(0, 8)}
                    </td>
                    <td className="px-4 py-2.5 font-mono-tabular text-[13px] text-ink">
                      {formatDate(v.dateVisite, { locale })}
                    </td>
                    <td className="px-4 py-2.5 font-mono-tabular text-[13px] text-ink">
                      {formatDate(v.prochaineEcheance, { locale })}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={alertTone(level)}>
                        {level === "OVERDUE" ? t("compliance.overdue") : t("compliance.dueSoon")}
                      </Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </Card>
    </>
  );
}
