"use client";

import { useQuery } from "@tanstack/react-query";
import { Calendar, ChevronLeft, FileText, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Badge } from "@ksm/shared/components/ui/badge";
import { Button } from "@ksm/shared/components/ui/button";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { Label } from "@ksm/shared/components/ui/input";
import { Link } from "@ksm/shared/i18n/navigation";
import { apiFetch, BffApiError } from "@ksm/shared/lib/api-client";
import { formatDate } from "@ksm/shared/lib/format";
import { alertLevel, alertTone } from "@ksm/shared/lib/medical-status";
import type { MedicalCertificateResponse } from "@ksm/shared/server/ksm/modules/medical";

export function CertificateDetail({ certificateId }: { certificateId: string }) {
  const t = useTranslations("medical");
  const locale = useLocale() as "fr" | "en";

  const query = useQuery({
    queryKey: ["hrm", "medical", "certificate", certificateId],
    queryFn: () =>
      apiFetch<MedicalCertificateResponse>(`/api/hrm/medical/certificates/${certificateId}`),
  });

  if (query.isLoading) {
    return (
      <div className="grid place-items-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
      </div>
    );
  }
  if (query.error || !query.data) {
    return (
      <div className="rounded-[20px] border border-line bg-white p-10 text-center text-ink-3">
        {query.error instanceof BffApiError ? query.error.message : "—"}
      </div>
    );
  }

  const c = query.data;
  const lvl = alertLevel(c.dateExpiration);
  const reference = `CR-${c.id.slice(0, 4).toUpperCase()}-${c.id.slice(4, 8).toUpperCase()}`;

  return (
    <>
      <PageHeader
        breadcrumb={[
          { label: "KSM HRM" },
          { label: t("title"), href: "/medical" },
          { label: reference },
        ]}
        title={
          <span className="flex items-center gap-3">
            <FileText className="h-6 w-6 text-orange-500" />
            {c.typeCertificat}
          </span>
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-3">
            <Badge tone={alertTone(lvl)}>{t(`alert.${lvl}`)}</Badge>
            <span className="font-mono-tabular text-[12px] text-ink-3">{reference}</span>
            <span className="text-[12.5px] text-ink-3">{c.statut}</span>
          </span>
        }
        actions={
          <Link href="/medical">
            <Button type="button" variant="secondary">
              <ChevronLeft className="h-4 w-4" />
              {t("detail.back")}
            </Button>
          </Link>
        }
      />

      <Card>
        <CardContent padding="lg">
          <dl className="grid grid-cols-2 gap-x-8 gap-y-4 md:grid-cols-4">
            <Detail label={t("certificates.columns.type")} value={c.typeCertificat} />
            <Detail
              label={t("certificates.columns.emission")}
              value={formatDate(c.dateEmission, { locale })}
              mono
            />
            <Detail
              label={t("certificates.columns.expiration")}
              value={
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-3 w-3 text-ink-3" />
                  {formatDate(c.dateExpiration, { locale })}
                </span>
              }
              mono
            />
            <Detail label={t("certificates.columns.statut")} value={c.statut} />
            <Detail
              label={t("detail.file")}
              value={
                c.fichierId ? (
                  <a
                    href={`/api/files/${c.fichierId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-orange-600 hover:text-orange-700"
                  >
                    <FileText className="h-3 w-3" />
                    {t("detail.viewFile")}
                  </a>
                ) : (
                  "—"
                )
              }
            />
          </dl>
          <p className="mt-6 text-[12px] text-ink-4">
            ID · <span className="font-mono-tabular">{c.id}</span>
          </p>
        </CardContent>
      </Card>
    </>
  );
}

function Detail({ label, value, mono }: { label: string; value: React.ReactNode; mono?: boolean }) {
  return (
    <div>
      <Label className="text-[11.5px] uppercase tracking-wider text-ink-4">{label}</Label>
      <p
        className={
          mono
            ? "mt-0.5 font-mono-tabular text-[13.5px] font-bold text-ink"
            : "mt-0.5 text-[14px] font-medium text-ink"
        }
      >
        {value}
      </p>
    </div>
  );
}
