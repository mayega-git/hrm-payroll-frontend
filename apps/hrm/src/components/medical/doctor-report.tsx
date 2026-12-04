"use client";

import { useQuery } from "@tanstack/react-query";
import { FileDown, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Button } from "@ksm/shared/components/ui/button";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { apiFetch } from "@ksm/shared/lib/api-client";
import { alertLevel } from "@ksm/shared/lib/medical-status";
import type {
  AptitudeResult,
  MedicalConvocationResponse,
  MedicalVisitResponse,
  VisitType,
} from "@ksm/shared/server/ksm/modules/medical";

const VISIT_TYPES: VisitType[] = ["EMBAUCHE", "PERIODIQUE", "REPRISE", "PRE_REPRISE", "SPONTANEE"];
const APTITUDES: AptitudeResult[] = [
  "APTE",
  "APTE_AVEC_RESTRICTIONS",
  "INAPTE_TEMPORAIRE",
  "INAPTE_DEFINITIF",
];
const APT_COLOR: Record<AptitudeResult, string> = {
  APTE: "bg-success-500",
  APTE_AVEC_RESTRICTIONS: "bg-warning-500",
  INAPTE_TEMPORAIRE: "bg-danger-500",
  INAPTE_DEFINITIF: "bg-danger-600",
};

/**
 * On-screen preview of the occupational physician's annual activity report — visit volume by type,
 * fitness distribution and surveillance status over a year.
 *
 * The report the physician signs and transmits to the ministry is the PDF rendered server-side by
 * hrm-core on the organization's letterhead, downloaded from the toolbar. Printing this page would
 * produce a screenshot of the app, so no print action is offered.
 */
export function DoctorReport() {
  const t = useTranslations("medical");
  const tr = useTranslations("medical.report");
  const tApt = useTranslations("medical.aptitude");
  const tVisit = useTranslations("medical.visitType");
  const [year, setYear] = React.useState(new Date().getFullYear());

  const visitsQuery = useQuery({
    queryKey: ["hrm", "medical", "visits"],
    queryFn: () => apiFetch<MedicalVisitResponse[]>("/api/hrm/medical/visits"),
  });
  const convocationsQuery = useQuery({
    queryKey: ["hrm", "medical", "convocations"],
    queryFn: () => apiFetch<MedicalConvocationResponse[]>("/api/hrm/medical/convocations"),
  });

  const allVisits = React.useMemo(() => visitsQuery.data ?? [], [visitsQuery.data]);
  const years = React.useMemo(() => {
    const set = new Set<number>([new Date().getFullYear()]);
    for (const v of allVisits) set.add(new Date(v.dateVisite).getFullYear());
    return [...set].sort((a, b) => b - a);
  }, [allVisits]);

  const visits = React.useMemo(
    () => allVisits.filter((v) => new Date(v.dateVisite).getFullYear() === year),
    [allVisits, year],
  );
  const convocations = convocationsQuery.data ?? [];

  const byType = React.useMemo(() => {
    const m = new Map<VisitType, number>();
    for (const v of visits) if (v.visitType) m.set(v.visitType, (m.get(v.visitType) ?? 0) + 1);
    return m;
  }, [visits]);
  const byAptitude = React.useMemo(() => {
    const m = new Map<AptitudeResult, number>();
    for (const v of visits) m.set(v.resultatAptitude, (m.get(v.resultatAptitude) ?? 0) + 1);
    return m;
  }, [visits]);

  const total = visits.length;
  const fitRate = total ? Math.round(((byAptitude.get("APTE") ?? 0) / total) * 100) : 0;
  const honored = convocations.filter((c) => c.statut === "HONORED").length;
  const pending = convocations.filter((c) => c.statut === "PENDING").length;
  const overdue = allVisits.filter((v) => alertLevel(v.prochaineEcheance) === "OVERDUE").length;

  if (visitsQuery.isLoading) {
    return (
      <div className="grid place-items-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        breadcrumb={[{ label: tr("title") }]}
        title={tr("title")}
        subtitle={tr("subtitle")}
        actions={
          <div className="flex items-center gap-2">
            <select
              value={year}
              onChange={(e) => setYear(Number(e.target.value))}
              className="h-10 rounded-[11px] border border-line bg-white px-3 text-[13px] font-semibold text-ink outline-none focus:border-orange-400"
            >
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
            <a href={`/api/hrm/medical/activity-report?year=${year}`} target="_blank" rel="noreferrer">
              <Button>
                <FileDown className="h-4 w-4" />
                {tr("downloadPdf")}
              </Button>
            </a>
          </div>
        }
      />

      <p className="mb-5 rounded-[10px] border border-line bg-bg-soft px-4 py-3 text-[12.5px] text-ink-3">
        {tr("previewNotice")}
      </p>

      <div>
        <div className="mb-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Tile label={tr("kpi.total")} value={String(total)} />
          <Tile label={tr("kpi.fitRate")} value={`${fitRate}%`} />
          <Tile label={tr("kpi.honored")} value={String(honored)} sub={tr("kpi.pending", { n: pending })} />
          <Tile label={tr("kpi.overdue")} value={String(overdue)} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <Head title={tr("byType")} />
            <CardContent padding="md">
              {VISIT_TYPES.map((vt) => (
                <Bar
                  key={vt}
                  label={tVisit(vt)}
                  value={byType.get(vt) ?? 0}
                  max={total}
                  color="bg-orange-500"
                />
              ))}
            </CardContent>
          </Card>

          <Card>
            <Head title={tr("byAptitude")} />
            <CardContent padding="md">
              {APTITUDES.map((a) => (
                <Bar
                  key={a}
                  label={tApt(a)}
                  value={byAptitude.get(a) ?? 0}
                  max={total}
                  color={APT_COLOR[a]}
                />
              ))}
            </CardContent>
          </Card>
        </div>

        <p className="mt-6 text-[10.5px] leading-relaxed text-ink-4">{tr("footer")}</p>
      </div>
    </div>
  );
}

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card>
      <CardContent padding="md">
        <div className="font-display text-[26px] font-bold leading-none text-ink">{value}</div>
        <div className="mt-1.5 text-[12px] text-ink-3">{label}</div>
        {sub && <div className="mt-0.5 text-[11px] text-ink-4">{sub}</div>}
      </CardContent>
    </Card>
  );
}

function Head({ title }: { title: string }) {
  return (
    <div className="border-b border-line-soft px-5 py-3.5">
      <h3 className="text-[14px] font-bold text-ink">{title}</h3>
    </div>
  );
}

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max ? Math.round((value / max) * 100) : 0;
  return (
    <div className="flex items-center gap-3 py-1.5">
      <span className="w-[42%] truncate text-[12.5px] text-ink-2">{label}</span>
      <span className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-bg-soft">
        <span className={`absolute inset-y-0 left-0 rounded-full ${color}`} style={{ width: `${pct}%` }} />
      </span>
      <span className="w-8 text-right font-mono-tabular text-[12px] font-semibold text-ink">{value}</span>
    </div>
  );
}
