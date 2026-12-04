"use client";

import { useQuery } from "@tanstack/react-query";
import { AlertTriangle, Banknote, CalendarRange, GraduationCap, Loader2, Plus, Users } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { useForm, useWatch } from "react-hook-form";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { TrainingPreviewCard } from "@/components/trainings/training-preview-card";
import { AppLink as Link, useAppRouter as useRouter } from "@ksm/shared/components/ui/app-link";
import { Avatar } from "@ksm/shared/components/ui/avatar";
import { Button } from "@ksm/shared/components/ui/button";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { Field, Input } from "@ksm/shared/components/ui/input";
import { useSession } from "@ksm/shared/components/providers/session-provider";
import { useOfflineMutation } from "@ksm/shared/hooks/use-offline-mutation";
import { apiFetch } from "@ksm/shared/lib/api-client";
import { cn } from "@ksm/shared/lib/utils";
import type { EmployeeResponse } from "@ksm/shared/server/ksm/modules/employees";
import type { PlanTrainingRequest, TrainingResponse } from "@ksm/shared/server/ksm/modules/trainings";

type FormValues = {
  intitule: string;
  organisme: string;
  dateDebut: string;
  dateFin: string;
  cout: string;
  nbPlaces: string;
  lieu: string;
};

type SubmitValues = FormValues & { participantEmployeeIds: string[] };

export function NewTrainingForm() {
  const t = useTranslations("trainings");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const tVal = useTranslations("validation");
  const locale = useLocale() as "fr" | "en";
  const router = useRouter();
  const { session } = useSession();
  const today = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isValid },
  } = useForm<FormValues>({
    mode: "onChange",
    defaultValues: {
      intitule: "",
      organisme: "",
      dateDebut: today,
      dateFin: today,
      cout: "",
      nbPlaces: "",
      lieu: "",
    },
  });

  const values = useWatch({ control }) as Partial<FormValues>;
  const start = values.dateDebut ?? "";
  const end = values.dateFin ?? "";
  // Chronology guard: the end date can never precede the start date.
  const datesInvalid = !!start && !!end && new Date(end) < new Date(start);

  // Required participants — enrolled and notified by email on creation.
  const [participants, setParticipants] = React.useState<Set<string>>(new Set());
  const [search, setSearch] = React.useState("");
  const orgId = session?.workspace?.organizationId;
  const employeesQuery = useQuery({
    queryKey: ["hrm", "employees", "list", orgId],
    queryFn: () => {
      const params = new URLSearchParams(orgId ? { organizationId: orgId } : {});
      return apiFetch<EmployeeResponse[]>(`/api/hrm/employees?${params}`);
    },
  });
  const employees = React.useMemo(
    () => (employeesQuery.data ?? []).filter((e) => e.status === "ACTIVE"),
    [employeesQuery.data],
  );
  const filteredEmployees = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return employees;
    return employees.filter(
      (e) =>
        (e.actorDisplayName ?? "").toLowerCase().includes(q) || e.matricule.toLowerCase().includes(q),
    );
  }, [employees, search]);

  function toggleParticipant(id: string) {
    setParticipants((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const mutation = useOfflineMutation<SubmitValues, TrainingResponse>({
    url: "/api/hrm/trainings",
    method: "POST",
    body: (v): PlanTrainingRequest & { participantEmployeeIds: string[] } => ({
      intitule: v.intitule.trim(),
      organisme: v.organisme.trim() || null,
      dateDebut: v.dateDebut || null,
      dateFin: v.dateFin || null,
      cout: v.cout ? Number(v.cout) : null,
      nbPlaces: v.nbPlaces ? Number(v.nbPlaces) : null,
      lieu: v.lieu.trim() || null,
      participantEmployeeIds: v.participantEmployeeIds,
    }),
    userId: session?.user.userId ?? "",
    label: (v) => `${t("new.title")} — ${v.intitule.trim()}`,
    queuedMessage: tCommon("offline.queued"),
    doneMessage: t("new.success"),
    errorMessage: tErrors("unknown"),
    invalidateKey: ["hrm", "trainings"],
    onDone: (created) => router.push(`/trainings/${created.id}`),
    onQueued: () => router.push("/trainings"),
  });

  const coutNum = values.cout ? Number(values.cout) : null;
  const placesNum = values.nbPlaces ? Number(values.nbPlaces) : null;

  return (
    <form
      onSubmit={handleSubmit((v) =>
        mutation.mutate({ ...v, participantEmployeeIds: [...participants] }),
      )}
    >
      <PageHeader
        breadcrumb={[
          { label: "KSM HRM" },
          { label: t("title"), href: "/trainings" },
          { label: t("new.title") },
        ]}
        title={t("new.title")}
        subtitle={t("new.subtitle")}
        actions={
          <>
            <Link href="/trainings">
              <Button type="button" variant="secondary">
                {tCommon("actions.cancel")}
              </Button>
            </Link>
            <Button type="submit" disabled={!isValid || datesInvalid || mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              {t("new.submit")}
            </Button>
          </>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-5">
          <Card>
            <CardContent padding="lg">
              <SectionTitle icon={GraduationCap} label={t("new.sections.about")} />
              <div className="mt-4 grid grid-cols-2 gap-4">
                <Field
                  label={t("new.fields.intitule")}
                  error={errors.intitule && tVal("required")}
                  className="col-span-2"
                >
                  <Input
                    placeholder={t("new.fields.intitulePlaceholder")}
                    {...register("intitule", { required: true, minLength: 3 })}
                  />
                </Field>
                <Field label={t("new.fields.organisme")}>
                  <Input
                    placeholder={t("new.fields.organismePlaceholder")}
                    {...register("organisme")}
                  />
                </Field>
                <Field label={t("new.fields.lieu")}>
                  <Input placeholder={t("new.fields.lieuPlaceholder")} {...register("lieu")} />
                </Field>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent padding="lg">
              <SectionTitle icon={CalendarRange} label={t("new.sections.schedule")} />
              <div className="mt-4 grid grid-cols-2 gap-4">
                <Field label={t("new.fields.dateDebut")} error={errors.dateDebut && tVal("required")}>
                  <Input type="date" {...register("dateDebut", { required: true })} />
                </Field>
                <Field
                  label={t("new.fields.dateFin")}
                  error={datesInvalid ? tVal("dateRange.endBeforeStart") : undefined}
                >
                  <Input
                    type="date"
                    min={start || today}
                    className={datesInvalid ? "border-danger-400 focus:border-danger-500" : undefined}
                    {...register("dateFin", {
                      required: true,
                      validate: (v) =>
                        !start || !v || new Date(v) >= new Date(start)
                          ? true
                          : tVal("dateRange.endBeforeStart"),
                    })}
                  />
                </Field>
              </div>
              {datesInvalid && (
                <div className="mt-3 flex items-center gap-2 rounded-[10px] border border-danger-200 bg-danger-50 px-3 py-2 text-[12px] font-medium text-danger-600">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                  {tVal("dateRange.endBeforeStart")}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardContent padding="lg">
              <SectionTitle icon={Banknote} label={t("new.sections.logistics")} />
              <div className="mt-4 grid grid-cols-2 gap-4">
                <Field label={t("new.fields.cout")}>
                  <Input type="number" min={0} step={1000} {...register("cout")} />
                </Field>
                <Field label={t("new.fields.nbPlaces")}>
                  <Input type="number" min={1} step={1} {...register("nbPlaces")} />
                </Field>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent padding="lg">
              <div className="flex items-center justify-between">
                <SectionTitle icon={Users} label={t("new.sections.participants")} />
                {participants.size > 0 && (
                  <span className="rounded-full bg-orange-50 px-2.5 py-1 font-mono-tabular text-[11.5px] font-semibold text-orange-700">
                    {t("new.participants.count", { count: participants.size })}
                  </span>
                )}
              </div>
              <p className="mt-1 text-[12.5px] text-ink-3">{t("new.participants.hint")}</p>

              <Input
                type="search"
                placeholder={t("new.participants.search")}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="mt-4"
              />

              {employeesQuery.isLoading ? (
                <div className="flex items-center gap-2 py-6 text-[13px] text-ink-3">
                  <Loader2 className="h-4 w-4 animate-spin" /> {tCommon("loading")}
                </div>
              ) : filteredEmployees.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-ink-3">{t("new.participants.empty")}</p>
              ) : (
                <ul className="mt-3 max-h-[300px] overflow-y-auto rounded-[12px] border border-line">
                  {filteredEmployees.map((e, i) => {
                    const on = participants.has(e.id);
                    const name = e.actorDisplayName ?? e.matricule;
                    return (
                      <li key={e.id}>
                        <label
                          className={cn(
                            "flex cursor-pointer items-center gap-3 px-4 py-2.5",
                            i > 0 && "border-t border-line-soft",
                            on ? "bg-orange-50/40" : "hover:bg-bg-dim",
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={on}
                            onChange={() => toggleParticipant(e.id)}
                            className="h-4 w-4 rounded-[5px] border-line accent-orange-500"
                          />
                          <Avatar name={name} size="sm" tone="orange" />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-ink">{name}</p>
                            <p className="font-mono-tabular text-[11px] text-ink-3">{e.matricule}</p>
                          </div>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Live preview — identical to the catalog card */}
        <aside className="lg:sticky lg:top-2 lg:self-start">
          <TrainingPreviewCard
            headerLabel={t("new.preview.title")}
            title={values.intitule?.trim() || t("new.preview.untitled")}
            organisme={values.organisme}
            lieu={values.lieu}
            dateDebut={start || null}
            dateFin={datesInvalid ? null : end || null}
            cout={coutNum}
            nbPlaces={placesNum}
            locale={locale}
          />
        </aside>
      </div>
    </form>
  );
}

function SectionTitle({
  icon: Icon,
  label,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}) {
  return (
    <h2 className="flex items-center gap-2 text-[13px] font-bold tracking-tight text-ink">
      <Icon className="h-4 w-4 text-orange-500" />
      {label}
    </h2>
  );
}
