"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2, ShieldCheck } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Avatar } from "@ksm/shared/components/ui/avatar";
import { Badge } from "@ksm/shared/components/ui/badge";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { apiFetch } from "@ksm/shared/lib/api-client";
import { formatDate } from "@ksm/shared/lib/format";
import { alertLevel, alertTone, aptitudeTone } from "@ksm/shared/lib/medical-status";
import { fileSrc } from "@ksm/shared/lib/utils";
import type { EmployeeResponse } from "@ksm/shared/server/ksm/modules/employees";
import type { MedicalFitnessResponse } from "@ksm/shared/server/ksm/modules/medical";

/**
 * HR-facing medical view: the fitness conclusion only (apte/inapte + restrictions + dates).
 * No motif, no certificate, no clinical detail — medical confidentiality is preserved.
 */
export function FitnessOverview() {
  const t = useTranslations("medical");
  const tf = useTranslations("medical.fitness");
  const tApt = useTranslations("medical.aptitude");
  const tVisit = useTranslations("medical.visitType");
  const locale = useLocale() as "fr" | "en";

  const fitnessQuery = useQuery({
    queryKey: ["hrm", "medical", "fitness"],
    queryFn: () => apiFetch<MedicalFitnessResponse[]>("/api/hrm/medical/fitness"),
    refetchInterval: 60_000,
  });
  const employeesQuery = useQuery({
    queryKey: ["hrm", "employees", "list"],
    queryFn: () => apiFetch<EmployeeResponse[]>("/api/hrm/employees"),
  });
  const empOf = (id: string) => employeesQuery.data?.find((e) => e.id === id);

  // Latest fitness per employee.
  const latest = React.useMemo(() => {
    const map = new Map<string, MedicalFitnessResponse>();
    for (const f of fitnessQuery.data ?? []) {
      const prev = map.get(f.employeeId);
      if (!prev || f.dateVisite > prev.dateVisite) map.set(f.employeeId, f);
    }
    return [...map.values()].sort((a, b) => a.prochaineEcheance.localeCompare(b.prochaineEcheance));
  }, [fitnessQuery.data]);

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "KSM HRM" }, { label: tf("title") }]}
        title={tf("title")}
        subtitle={tf("subtitle")}
      />

      <Card>
        {fitnessQuery.isLoading ? (
          <div className="grid place-items-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-orange-500" />
          </div>
        ) : latest.length === 0 ? (
          <CardContent padding="lg">
            <p className="flex items-center justify-center gap-2 text-center text-[13px] text-ink-3">
              <ShieldCheck className="h-4 w-4" />
              {tf("empty")}
            </p>
          </CardContent>
        ) : (
          <ul className="divide-y divide-line-soft">
            {latest.map((f) => {
              const e = empOf(f.employeeId);
              const name = e?.actorDisplayName ?? e?.matricule ?? `${f.employeeId.slice(0, 8)}…`;
              const lvl = alertLevel(f.prochaineEcheance);
              return (
                <li key={f.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                  <Avatar size="sm" name={name} src={fileSrc(e?.photoFileId)} />
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-semibold text-ink">{name}</span>
                    {f.restrictions && (
                      <span className="line-clamp-1 text-[11.5px] text-ink-3">{f.restrictions}</span>
                    )}
                  </span>
                  <span className="ml-auto flex items-center gap-3">
                    {f.visitType && (
                      <span className="hidden text-[11.5px] text-ink-3 sm:inline">{tVisit(f.visitType)}</span>
                    )}
                    <span className="font-mono-tabular text-[12px] text-ink-2">
                      {formatDate(f.prochaineEcheance, { locale })}
                    </span>
                    <Badge tone={alertTone(lvl)}>{t(`alert.${lvl}`)}</Badge>
                    <Badge tone={aptitudeTone(f.resultatAptitude)}>{tApt(f.resultatAptitude)}</Badge>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </>
  );
}
