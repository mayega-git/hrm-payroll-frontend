"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, Plus, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { useSession } from "@ksm/shared/components/providers/session-provider";
import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Button } from "@ksm/shared/components/ui/button";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { Field, Input, Textarea } from "@ksm/shared/components/ui/input";
import { Link, useRouter } from "@ksm/shared/i18n/navigation";
import { apiFetch, apiMutate, BffApiError } from "@ksm/shared/lib/api-client";
import type { EmployeeResponse } from "@ksm/shared/server/ksm/modules/employees";
import type { StoredFileResponse } from "@ksm/shared/server/ksm/modules/files";
import type {
  AptitudeResult,
  CreateMedicalVisitRequest,
  VisitType,
  MedicalVisitResponse,
} from "@ksm/shared/server/ksm/modules/medical";

type FormValues = {
  employeeId: string;
  visitType: VisitType;
  motif: string;
  dateVisite: string;
  medecin: string;
  resultatAptitude: AptitudeResult;
  restrictions: string;
  prochaineEcheance: string;
};

const VISIT_TYPES: VisitType[] = ["EMBAUCHE", "PERIODIQUE", "REPRISE", "PRE_REPRISE", "SPONTANEE"];
const APTITUDES: AptitudeResult[] = [
  "APTE",
  "APTE_AVEC_RESTRICTIONS",
  "INAPTE_TEMPORAIRE",
  "INAPTE_DEFINITIF",
];

export function NewVisitForm() {
  const t = useTranslations("medical.visits.new");
  const tApt = useTranslations("medical.aptitude");
  const tVisit = useTranslations("medical.visitType");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const tVal = useTranslations("validation");
  const router = useRouter();
  const queryClient = useQueryClient();
  const { session } = useSession();
  const today = new Date().toISOString().slice(0, 10);
  const nextYear = new Date(new Date().setFullYear(new Date().getFullYear() + 1))
    .toISOString()
    .slice(0, 10);

  const employeesQuery = useQuery({
    queryKey: ["hrm", "employees", "list"],
    queryFn: () => apiFetch<EmployeeResponse[]>("/api/hrm/employees"),
  });

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isValid },
  } = useForm<FormValues>({
    mode: "onChange",
    defaultValues: {
      employeeId: "",
      visitType: "PERIODIQUE",
      motif: "",
      dateVisite: today,
      medecin: "",
      resultatAptitude: "APTE",
      restrictions: "",
      prochaineEcheance: nextYear,
    },
  });
  const aptitude = watch("resultatAptitude");

  const [fileId, setFileId] = React.useState<string>("");
  const [uploading, setUploading] = React.useState(false);

  async function upload(file: File) {
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file, file.name);
      const res = await fetch("/api/files/upload", { method: "POST", body: fd });
      const json = (await res.json()) as { ok: boolean; data?: StoredFileResponse; message?: string };
      if (!res.ok || !json.ok || !json.data) throw new Error(json.message ?? "upload failed");
      setFileId(json.data.id);
    } catch (cause) {
      if (cause instanceof BffApiError) toast.error(cause.message);
      else toast.error(tErrors("unknown"));
    } finally {
      setUploading(false);
    }
  }

  const VISITS_KEY = ["hrm", "medical", "visits"];

  const mutation = useMutation({
    // Run even when offline so apiMutate can queue the write (React Query otherwise pauses it).
    networkMode: "always",
    mutationFn: (v: FormValues) => {
      const body: CreateMedicalVisitRequest = {
        employeeId: v.employeeId,
        visitType: v.visitType,
        motif: v.motif.trim() || null,
        dateVisite: v.dateVisite,
        medecin: v.medecin.trim(),
        resultatAptitude: v.resultatAptitude,
        restrictions: v.restrictions.trim() || null,
        prochaineEcheance: v.prochaineEcheance,
        // A file is uploaded online before submit; offline the visit is recorded without it and the
        // certificate can be attached later.
        certificatFileId: fileId || null,
      };
      return apiMutate<MedicalVisitResponse>("/api/hrm/medical/visits", {
        method: "POST",
        body,
        userId: session?.user.userId ?? "",
        label: `Visite — ${tVisit(v.visitType)}`,
      });
    },
    onMutate: async (v) => {
      await queryClient.cancelQueries({ queryKey: VISITS_KEY });
      const previous = queryClient.getQueryData<MedicalVisitResponse[]>(VISITS_KEY);
      if (previous) {
        const optimistic: MedicalVisitResponse = {
          id: `pending-${crypto.randomUUID()}`,
          employeeId: v.employeeId,
          visitType: v.visitType,
          motif: v.motif.trim() || null,
          dateVisite: v.dateVisite,
          medecin: v.medecin.trim(),
          resultatAptitude: v.resultatAptitude,
          restrictions: v.restrictions.trim() || null,
          prochaineEcheance: v.prochaineEcheance,
          certificatFileId: fileId || null,
        };
        queryClient.setQueryData<MedicalVisitResponse[]>(VISITS_KEY, [optimistic, ...previous]);
      }
      return { previous };
    },
    onSuccess: (result) => {
      if (result.queued) {
        // Offline: no server id to open — go back to the list where the optimistic visit shows.
        toast.success(t("queuedOffline"));
        router.push("/medical");
      } else {
        toast.success(t("success"));
        queryClient.invalidateQueries({ queryKey: VISITS_KEY });
        router.push(`/medical/visits/${result.data.id}`);
      }
    },
    onError: (cause, _v, context) => {
      if (context?.previous) queryClient.setQueryData(VISITS_KEY, context.previous);
      if (cause instanceof BffApiError) toast.error(cause.message);
      else toast.error(tErrors("unknown"));
    },
  });

  return (
    <form onSubmit={handleSubmit((v) => mutation.mutate(v))}>
      <PageHeader
        breadcrumb={[
          { label: "KSM HRM" },
          { label: useTranslations("medical")("title"), href: "/medical" },
          { label: t("title") },
        ]}
        title={t("title")}
        subtitle={t("subtitle")}
        actions={
          <>
            <Link href="/medical">
              <Button type="button" variant="secondary">
                {tCommon("actions.cancel")}
              </Button>
            </Link>
            <Button type="submit" disabled={!isValid || uploading || mutation.isPending}>
              {mutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {t("submit")}
            </Button>
          </>
        }
      />

      <Card>
        <CardContent padding="lg">
          <div className="grid grid-cols-2 gap-4">
            <Field
              label={t("fields.employee")}
              error={errors.employeeId && tVal("required")}
              className="col-span-2"
            >
              <select
                {...register("employeeId", { required: true })}
                className="w-full rounded-[11px] border border-line bg-white px-3.5 py-[11px] text-[13.5px] text-ink shadow-xs-brand outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-500/12"
              >
                <option value="">—</option>
                {(employeesQuery.data ?? []).map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.matricule} · {e.actorDisplayName ?? e.actorId.slice(0, 8)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("fields.visitType")}>
              <select
                {...register("visitType", { required: true })}
                className="w-full rounded-[11px] border border-line bg-white px-3.5 py-[11px] text-[13.5px] text-ink shadow-xs-brand outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-500/12"
              >
                {VISIT_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {tVisit(vt)}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t("fields.motif")}>
              <Input placeholder={t("fields.motifPlaceholder")} {...register("motif")} />
            </Field>
            <Field label={t("fields.dateVisite")}>
              <Input type="date" {...register("dateVisite", { required: true })} />
            </Field>
            <Field label={t("fields.prochaineEcheance")}>
              <Input type="date" {...register("prochaineEcheance", { required: true })} />
            </Field>
            <Field label={t("fields.medecin")} className="col-span-2">
              <Input
                placeholder={t("fields.medecinPlaceholder")}
                {...register("medecin", { required: true, minLength: 3 })}
              />
            </Field>
            <Field label={t("fields.aptitude")} className="col-span-2">
              <select
                {...register("resultatAptitude", { required: true })}
                className="w-full rounded-[11px] border border-line bg-white px-3.5 py-[11px] text-[13.5px] text-ink shadow-xs-brand outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-500/12"
              >
                {APTITUDES.map((a) => (
                  <option key={a} value={a}>
                    {tApt(a)}
                  </option>
                ))}
              </select>
            </Field>
            {aptitude !== "APTE" && (
              <Field label={t("fields.restrictions")} className="col-span-2">
                <Textarea
                  rows={3}
                  placeholder={t("fields.restrictionsPlaceholder")}
                  {...register("restrictions")}
                />
              </Field>
            )}
            <Field label={t("fields.certificat")} className="col-span-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-[11px] border border-dashed border-line bg-bg-soft px-3.5 py-3 text-[13px] text-ink-2 hover:border-orange-300">
                {uploading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : fileId ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-success-500" />
                ) : (
                  <Upload className="h-3.5 w-3.5" />
                )}
                {fileId ? "✓ PDF" : t("fields.certificat")}
                <input
                  type="file"
                  accept="application/pdf,image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) upload(f);
                  }}
                />
              </label>
            </Field>
          </div>
        </CardContent>
      </Card>
    </form>
  );
}
