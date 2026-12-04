"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, FileDown, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { Button } from "@ksm/shared/components/ui/button";
import { useSession } from "@ksm/shared/components/providers/session-provider";
import { Link } from "@ksm/shared/i18n/navigation";
import { apiFetch } from "@ksm/shared/lib/api-client";
import { formatDate } from "@ksm/shared/lib/format";
import type { EmployeeResponse } from "@ksm/shared/server/ksm/modules/employees";
import type { MedicalVisitResponse } from "@ksm/shared/server/ksm/modules/medical";

/**
 * On-screen preview of a visit's fitness sheet (fiche d'aptitude). Only the conclusion is shown
 * (no clinical detail), so it is HR-shareable.
 *
 * This is a preview, not the document: the legal sheet is a PDF rendered server-side by hrm-core
 * on the organization's letterhead, downloaded from the toolbar. Printing this page would produce
 * an unsigned screenshot of the app, which is why no print action is offered.
 */
export function AvisAptitude({ visitId }: { visitId: string }) {
  const t = useTranslations("medical.avis");
  const tApt = useTranslations("medical.aptitude");
  const tVisit = useTranslations("medical.visitType");
  const locale = useLocale() as "fr" | "en";
  const { session } = useSession();

  const visitQuery = useQuery({
    queryKey: ["hrm", "medical", "visit", visitId],
    queryFn: () => apiFetch<MedicalVisitResponse>(`/api/hrm/medical/visits/${visitId}`),
  });
  const v = visitQuery.data;
  const employeeQuery = useQuery({
    queryKey: ["hrm", "employee", v?.employeeId],
    queryFn: () => apiFetch<EmployeeResponse>(`/api/hrm/employees/${v!.employeeId}`),
    enabled: !!v?.employeeId,
  });

  if (visitQuery.isLoading || !v) {
    return (
      <div className="grid place-items-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
      </div>
    );
  }

  const e = employeeQuery.data;
  const employeeName = e?.actorDisplayName ?? e?.matricule ?? v.employeeId.slice(0, 8);
  const reference = `AV-${v.id.slice(0, 4).toUpperCase()}-${v.id.slice(4, 8).toUpperCase()}`;
  const orgName = session?.workspace?.organizationName ?? "";
  const isFit = v.resultatAptitude === "APTE";

  return (
    <div>
      <div className="mb-5 flex items-center justify-between">
        <Link href={`/medical/visits/${visitId}`}>
          <Button variant="secondary">
            <ChevronLeft className="h-4 w-4" />
            {t("back")}
          </Button>
        </Link>
        <a
          href={`/api/hrm/medical/visits/${visitId}/fitness-certificate`}
          target="_blank"
          rel="noreferrer"
        >
          <Button>
            <FileDown className="h-4 w-4" />
            {t("downloadPdf")}
          </Button>
        </a>
      </div>

      <p className="mb-5 rounded-[10px] border border-line bg-bg-soft px-4 py-3 text-[12.5px] text-ink-3">
        {t("previewNotice")}
      </p>

      {/* on-screen preview of the sheet */}
      <div className="mx-auto max-w-[820px] rounded-[6px] border border-line bg-white px-12 py-12 text-ink shadow-lg-brand">
        <div className="flex items-start justify-between border-b-2 border-ink pb-4">
          <div>
            {orgName && (
              <div className="font-serif text-[20px] font-semibold tracking-tight">{orgName}</div>
            )}
            <div className="text-[12px] text-ink-3">{t("service")}</div>
          </div>
          <div className="text-right text-[11px] text-ink-3">
            <div className="font-mono-tabular">{reference}</div>
            <div>{formatDate(v.dateVisite, { locale })}</div>
          </div>
        </div>

        <h1 className="mt-8 text-center font-serif text-[26px] font-semibold uppercase tracking-tight">
          {t("title")}
        </h1>

        <div className="mt-8 grid grid-cols-2 gap-x-10 gap-y-3 text-[13.5px]">
          <Line label={t("employee")} value={employeeName} />
          <Line label={t("matricule")} value={e?.matricule ?? "—"} />
          <Line label={t("visitType")} value={v.visitType ? tVisit(v.visitType) : "—"} />
          <Line label={t("visitDate")} value={formatDate(v.dateVisite, { locale })} />
        </div>

        {/* conclusion */}
        <div
          className={`mt-9 rounded-[8px] border-2 px-6 py-5 ${
            isFit ? "border-success-500 bg-success-50" : "border-danger-500 bg-danger-50"
          }`}
        >
          <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-3">
            {t("conclusion")}
          </div>
          <div
            className={`mt-1 font-serif text-[24px] font-bold ${
              isFit ? "text-success-600" : "text-danger-600"
            }`}
          >
            {tApt(v.resultatAptitude)}
          </div>
          {v.restrictions && (
            <p className="mt-3 whitespace-pre-line text-[13.5px] leading-relaxed text-ink-2">
              <span className="font-semibold">{t("restrictions")} : </span>
              {v.restrictions}
            </p>
          )}
        </div>

        <div className="mt-6 text-[13.5px]">
          <Line label={t("nextVisit")} value={formatDate(v.prochaineEcheance, { locale })} />
        </div>

        {/* signature */}
        <div className="mt-16 flex justify-end">
          <div className="w-[260px] text-center">
            <div className="text-[12.5px] text-ink-3">{t("physician")}</div>
            <div className="mt-1 font-semibold text-ink">{v.medecin}</div>
            <div className="mt-12 border-t border-ink/40 pt-1 text-[11px] text-ink-4">
              {t("signature")}
            </div>
          </div>
        </div>

        <p className="mt-12 border-t border-line pt-3 text-[10.5px] leading-relaxed text-ink-4">
          {t("footer")}
        </p>
      </div>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10.5px] font-semibold uppercase tracking-wider text-ink-4">{label}</div>
      <div className="mt-0.5 font-medium">{value}</div>
    </div>
  );
}
