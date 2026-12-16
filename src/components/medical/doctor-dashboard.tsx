"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarClock, FileText, HeartPulse, Loader2, Plus, ShieldAlert } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Avatar } from "@ksm/shared/components/ui/avatar";
import { Badge } from "@ksm/shared/components/ui/badge";
import { Button } from "@ksm/shared/components/ui/button";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { useCan } from "@ksm/shared/hooks/use-can";
import { Link, useRouter } from "@ksm/shared/i18n/navigation";
import { apiFetch } from "@ksm/shared/lib/api-client";
import { formatDate } from "@ksm/shared/lib/format";
import { alertLevel, alertTone, aptitudeTone } from "@ksm/shared/lib/medical-status";
import { fileSrc } from "@ksm/shared/lib/utils";
import type { EmployeeResponse } from "@ksm/shared/server/ksm/modules/employees";
import type { MedicalVisitResponse } from "@ksm/shared/server/ksm/modules/medical";

/** The occupational physician's cockpit: surveillance due-dates, active unfitness,
 *  and activity KPIs — computed from the visit ledger (next-due + aptitude). */
export function DoctorDashboard() {
  const t = useTranslations("medical");
  const td = useTranslations("medical.dashboard");
  const tVisit = useTranslations("medical.visitType");
  const locale = useLocale() as "fr" | "en";
  const router = useRouter();
  const canCreate = useCan("hrm:medical:create");

  const visitsQuery = useQuery({
    queryKey: ["hrm", "medical", "visits"],
    queryFn: () => apiFetch<MedicalVisitResponse[]>("/api/hrm/medical/visits"),
    refetchInterval: 60_000,
  });
  const employeesQuery = useQuery({
    queryKey: ["hrm", "employees", "list"],
    queryFn: () => apiFetch<EmployeeResponse[]>("/api/hrm/employees"),
  });

  const visits = React.useMemo(() => visitsQuery.data ?? [], [visitsQuery.data]);
  const employees = React.useMemo(() => employeesQuery.data ?? [], [employeesQuery.data]);
  const empOf = React.useCallback(
    (id: string) => employees.find((e) => e.id === id),
    [employees],
  );

  // Latest visit per employee — the current occupational status of each worker.
  const latestByEmployee = React.useMemo(() => {
    const map = new Map<string, MedicalVisitResponse>();
    for (const v of visits) {
      const prev = map.get(v.employeeId);
      if (!prev || v.dateVisite > prev.dateVisite) map.set(v.employeeId, v);
    }
    return [...map.values()];
  }, [visits]);

  const kpis = React.useMemo(() => {
    const yearStart = new Date(new Date().getFullYear(), 0, 1);
    return {
      visitsThisYear: visits.filter((v) => new Date(v.dateVisite) >= yearStart).length,
      overdue: latestByEmployee.filter((v) => alertLevel(v.prochaineEcheance) === "OVERDUE").length,
      dueSoon: latestByEmployee.filter((v) => alertLevel(v.prochaineEcheance) === "DUE_SOON").length,
      unfit: latestByEmployee.filter((v) => v.resultatAptitude !== "APTE").length,
    };
  }, [visits, latestByEmployee]);

  // Surveillance schedule: workers whose next visit is overdue or due soon, most urgent first.
  const surveillance = React.useMemo(
    () =>
      latestByEmployee
        .filter((v) => alertLevel(v.prochaineEcheance) !== "OK")
        .sort((a, b) => a.prochaineEcheance.localeCompare(b.prochaineEcheance)),
    [latestByEmployee],
  );

  // Watchlist: workers with a restriction or an unfitness decision on their latest visit.
  const watchlist = React.useMemo(
    () =>
      latestByEmployee
        .filter((v) => v.resultatAptitude !== "APTE")
        .sort((a, b) => b.dateVisite.localeCompare(a.dateVisite)),
    [latestByEmployee],
  );

  const loading = visitsQuery.isLoading || employeesQuery.isLoading;

  function Worker({ v }: { v: MedicalVisitResponse }) {
    const e = empOf(v.employeeId);
    const name = e?.actorDisplayName ?? e?.matricule ?? `${v.employeeId.slice(0, 8)}…`;
    return (
      <span className="flex min-w-0 items-center gap-2.5">
        <Avatar size="sm" name={name} src={fileSrc(e?.photoFileId)} />
        <span className="min-w-0">
          <span className="block truncate text-[13px] font-semibold text-ink">{name}</span>
          {e?.matricule && (
            <span className="font-mono-tabular text-[10.5px] text-ink-4">{e.matricule}</span>
          )}
        </span>
      </span>
    );
  }

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "KSM HRM" }, { label: td("title") }]}
        title={td("title")}
        subtitle={td("subtitle")}
        actions={
          canCreate ? (
            <>
              <Link href="/medical">
                <Button variant="secondary">
                  <HeartPulse className="h-4 w-4" />
                  {td("openMedical")}
                </Button>
              </Link>
              <Link href="/medical/visits/new">
                <Button>
                  <Plus className="h-4 w-4" />
                  {t("visits.addVisit")}
                </Button>
              </Link>
            </>
          ) : undefined
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Tile label={td("kpi.visitsThisYear")} value={kpis.visitsThisYear} tone="bg-orange-500" />
        <Tile label={td("kpi.overdue")} value={kpis.overdue} tone="bg-danger-500" />
        <Tile label={td("kpi.dueSoon")} value={kpis.dueSoon} tone="bg-warning-500" />
        <Tile label={td("kpi.unfit")} value={kpis.unfit} tone="bg-violet-500" />
      </div>

      {loading ? (
        <div className="grid place-items-center py-16">
          <Loader2 className="h-7 w-7 animate-spin text-orange-500" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {/* Surveillance schedule */}
          <Card>
            <SectionHead icon={CalendarClock} title={td("surveillance.title")} count={surveillance.length} />
            {surveillance.length === 0 ? (
              <CardContent padding="lg">
                <p className="text-center text-[13px] text-ink-3">{td("surveillance.empty")}</p>
              </CardContent>
            ) : (
              <ul className="divide-y divide-line-soft">
                {surveillance.slice(0, 8).map((v) => {
                  const lvl = alertLevel(v.prochaineEcheance);
                  return (
                    <li
                      key={v.id}
                      className="flex cursor-pointer items-center gap-3 px-5 py-3 hover:bg-bg-soft"
                      onClick={() => router.push(`/medical/visits/${v.id}`)}
                    >
                      <Worker v={v} />
                      <span className="ml-auto flex items-center gap-3">
                        {v.visitType && (
                          <span className="hidden text-[11.5px] text-ink-3 sm:inline">
                            {tVisit(v.visitType)}
                          </span>
                        )}
                        <span className="font-mono-tabular text-[12px] text-ink-2">
                          {formatDate(v.prochaineEcheance, { locale })}
                        </span>
                        <Badge tone={alertTone(lvl)}>{t(`filters.${lvl === "OVERDUE" ? "due" : "dueSoon"}`)}</Badge>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {/* Active unfitness / restrictions */}
          <Card>
            <SectionHead icon={ShieldAlert} title={td("watchlist.title")} count={watchlist.length} />
            {watchlist.length === 0 ? (
              <CardContent padding="lg">
                <p className="text-center text-[13px] text-ink-3">{td("watchlist.empty")}</p>
              </CardContent>
            ) : (
              <ul className="divide-y divide-line-soft">
                {watchlist.slice(0, 8).map((v) => (
                  <li
                    key={v.id}
                    className="flex cursor-pointer items-center gap-3 px-5 py-3 hover:bg-bg-soft"
                    onClick={() => router.push(`/medical/visits/${v.id}`)}
                  >
                    <Worker v={v} />
                    <Badge tone={aptitudeTone(v.resultatAptitude)} className="ml-auto">
                      {t(`aptitude.${v.resultatAptitude}`)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      )}
    </>
  );
}

function Tile({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <Card>
      <CardContent padding="md">
        <div className="flex items-center gap-3">
          <span className={`grid h-9 w-9 place-items-center rounded-[10px] ${tone} text-white`}>
            <FileText className="h-4 w-4" />
          </span>
          <div>
            <div className="font-display text-[22px] font-bold leading-none text-ink">{value}</div>
            <div className="mt-1 text-[12px] text-ink-3">{label}</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function SectionHead({
  icon: Icon,
  title,
  count,
}: {
  icon: typeof CalendarClock;
  title: string;
  count: number;
}) {
  return (
    <div className="flex items-center justify-between border-b border-line-soft px-5 py-3.5">
      <h3 className="flex items-center gap-2 text-[14px] font-bold text-ink">
        <Icon className="h-4 w-4 text-orange-600" />
        {title}
      </h3>
      <span className="rounded-full bg-bg-soft px-2 py-0.5 text-[11.5px] font-semibold text-ink-3">
        {count}
      </span>
    </div>
  );
}
