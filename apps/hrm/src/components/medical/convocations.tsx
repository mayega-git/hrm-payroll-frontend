"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CalendarPlus, Check, Loader2, X } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Avatar } from "@ksm/shared/components/ui/avatar";
import { Badge } from "@ksm/shared/components/ui/badge";
import { Button } from "@ksm/shared/components/ui/button";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { Field, Input } from "@ksm/shared/components/ui/input";
import { useSession } from "@ksm/shared/components/providers/session-provider";
import { useCan } from "@ksm/shared/hooks/use-can";
import { apiFetch, apiMutate, BffApiError } from "@ksm/shared/lib/api-client";
import { formatDate } from "@ksm/shared/lib/format";
import { fileSrc } from "@ksm/shared/lib/utils";
import type { EmployeeResponse } from "@ksm/shared/server/ksm/modules/employees";
import type {
  ConvocationStatus,
  CreateMedicalConvocationRequest,
  MedicalConvocationResponse,
  VisitType,
} from "@ksm/shared/server/ksm/modules/medical";

const VISIT_TYPES: VisitType[] = ["EMBAUCHE", "PERIODIQUE", "REPRISE", "PRE_REPRISE", "SPONTANEE"];
const STATUS_TONE: Record<ConvocationStatus, "warning" | "success" | "gray"> = {
  PENDING: "warning",
  HONORED: "success",
  CANCELLED: "gray",
};

export function Convocations() {
  const t = useTranslations("medical");
  const tc = useTranslations("medical.convocations");
  const tVisit = useTranslations("medical.visitType");
  const tErrors = useTranslations("errors");
  const locale = useLocale() as "fr" | "en";
  const canCreate = useCan("hrm:medical:create");
  const queryClient = useQueryClient();
  const { session } = useSession();

  const listQuery = useQuery({
    queryKey: ["hrm", "medical", "convocations"],
    queryFn: () => apiFetch<MedicalConvocationResponse[]>("/api/hrm/medical/convocations"),
    refetchInterval: 60_000,
  });
  const employeesQuery = useQuery({
    queryKey: ["hrm", "employees", "list"],
    queryFn: () => apiFetch<EmployeeResponse[]>("/api/hrm/employees"),
  });
  const empOf = (id: string) => employeesQuery.data?.find((e) => e.id === id);

  const [form, setForm] = React.useState<{ employeeId: string; visitType: VisitType; date: string; motif: string }>({
    employeeId: "",
    visitType: "PERIODIQUE",
    date: new Date().toISOString().slice(0, 10),
    motif: "",
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["hrm", "medical", "convocations"] });

  const CONVOCATIONS_KEY = ["hrm", "medical", "convocations"];

  const createMut = useMutation({
    // Run even when offline: React Query pauses mutations by default when the network is down, which
    // would bypass our durable outbox. "always" lets apiMutate execute, fail, and queue the write.
    networkMode: "always",
    mutationFn: (body: CreateMedicalConvocationRequest) =>
      apiMutate<MedicalConvocationResponse>("/api/hrm/medical/convocations", {
        method: "POST",
        body,
        userId: session?.user.userId ?? "",
        label: `Convocation — ${empOf(body.employeeId)?.actorDisplayName ?? body.employeeId}`,
      }),
    // Show the convocation immediately, even offline, and roll back only on a real server error.
    onMutate: async (body) => {
      await queryClient.cancelQueries({ queryKey: CONVOCATIONS_KEY });
      const previous = queryClient.getQueryData<MedicalConvocationResponse[]>(CONVOCATIONS_KEY);
      const optimistic: MedicalConvocationResponse = {
        id: `pending-${crypto.randomUUID()}`,
        employeeId: body.employeeId,
        visitType: body.visitType,
        dateConvocation: body.dateConvocation,
        motif: body.motif ?? null,
        statut: "PENDING",
      };
      queryClient.setQueryData<MedicalConvocationResponse[]>(CONVOCATIONS_KEY, (current) => [
        optimistic,
        ...(current ?? []),
      ]);
      return { previous };
    },
    onSuccess: (result) => {
      setForm((f) => ({ ...f, employeeId: "", motif: "" }));
      if (result.queued) {
        // Offline: keep the optimistic row; the outbox will sync it on reconnect.
        toast.success(tc("queuedOffline"));
      } else {
        toast.success(tc("created"));
        invalidate();
      }
    },
    onError: (e, _body, context) => {
      if (context?.previous) queryClient.setQueryData(CONVOCATIONS_KEY, context.previous);
      toast.error(e instanceof BffApiError ? e.message : tErrors("unknown"));
    },
  });

  const statusMut = useMutation({
    networkMode: "always",
    mutationFn: ({ id, action }: { id: string; action: "honor" | "cancel" }) =>
      apiMutate<unknown>(`/api/hrm/medical/convocations/${id}/${action}`, {
        method: "POST",
        userId: session?.user.userId ?? "",
        label: action === "honor" ? tc("honored") : tc("cancelled"),
      }),
    onMutate: async ({ id, action }) => {
      await queryClient.cancelQueries({ queryKey: CONVOCATIONS_KEY });
      const previous = queryClient.getQueryData<MedicalConvocationResponse[]>(CONVOCATIONS_KEY);
      const nextStatus: ConvocationStatus = action === "honor" ? "HONORED" : "CANCELLED";
      queryClient.setQueryData<MedicalConvocationResponse[]>(CONVOCATIONS_KEY, (current) =>
        (current ?? []).map((c) => (c.id === id ? { ...c, statut: nextStatus } : c)),
      );
      return { previous };
    },
    onSuccess: (result) => {
      if (result.queued) toast.success(tc("queuedOffline"));
      else invalidate();
    },
    onError: (e, _vars, context) => {
      if (context?.previous) queryClient.setQueryData(CONVOCATIONS_KEY, context.previous);
      toast.error(e instanceof BffApiError ? e.message : tErrors("unknown"));
    },
  });

  const rows = listQuery.data ?? [];

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "KSM HRM" }, { label: t("title") }, { label: tc("title") }]}
        title={tc("title")}
        subtitle={tc("subtitle")}
      />

      {canCreate && (
        <Card className="mb-5">
          <CardContent padding="md">
            <form
              className="grid items-end gap-3 sm:grid-cols-[1.6fr_1fr_1fr_auto]"
              onSubmit={(e) => {
                e.preventDefault();
                if (!form.employeeId) return;
                createMut.mutate({
                  employeeId: form.employeeId,
                  visitType: form.visitType,
                  dateConvocation: form.date,
                  motif: form.motif.trim() || null,
                });
              }}
            >
              <Field label={tc("form.employee")}>
                <select
                  value={form.employeeId}
                  onChange={(e) => setForm((f) => ({ ...f, employeeId: e.target.value }))}
                  className="h-10 w-full rounded-[11px] border border-line bg-white px-3 text-[13px] text-ink outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-500/12"
                >
                  <option value="">—</option>
                  {(employeesQuery.data ?? []).map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.matricule} · {e.actorDisplayName ?? e.actorId.slice(0, 8)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={tc("form.visitType")}>
                <select
                  value={form.visitType}
                  onChange={(e) => setForm((f) => ({ ...f, visitType: e.target.value as VisitType }))}
                  className="h-10 w-full rounded-[11px] border border-line bg-white px-3 text-[13px] text-ink outline-none focus:border-orange-400 focus:ring-4 focus:ring-orange-500/12"
                >
                  {VISIT_TYPES.map((vt) => (
                    <option key={vt} value={vt}>
                      {tVisit(vt)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={tc("form.date")}>
                <Input
                  type="date"
                  className="h-10"
                  value={form.date}
                  onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                />
              </Field>
              <Button type="submit" disabled={!form.employeeId || createMut.isPending} className="h-10">
                {createMut.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarPlus className="h-4 w-4" />}
                {tc("form.submit")}
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        {listQuery.isLoading ? (
          <div className="grid place-items-center py-16">
            <Loader2 className="h-7 w-7 animate-spin text-orange-500" />
          </div>
        ) : rows.length === 0 ? (
          <CardContent padding="lg">
            <p className="text-center text-[13px] text-ink-3">{tc("empty")}</p>
          </CardContent>
        ) : (
          <ul className="divide-y divide-line-soft">
            {rows
              .slice()
              .sort((a, b) => a.dateConvocation.localeCompare(b.dateConvocation))
              .map((c) => {
                const e = empOf(c.employeeId);
                const name = e?.actorDisplayName ?? e?.matricule ?? `${c.employeeId.slice(0, 8)}…`;
                return (
                  <li key={c.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                    <Avatar size="sm" name={name} src={fileSrc(e?.photoFileId)} />
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-semibold text-ink">{name}</span>
                      <span className="text-[11.5px] text-ink-3">{tVisit(c.visitType)}</span>
                    </span>
                    <span className="ml-auto font-mono-tabular text-[12px] text-ink-2">
                      {formatDate(c.dateConvocation, { locale })}
                    </span>
                    <Badge tone={STATUS_TONE[c.statut]}>{tc(`status.${c.statut}`)}</Badge>
                    {c.statut === "PENDING" && canCreate && (
                      <span className="flex gap-1.5">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={statusMut.isPending}
                          onClick={() => statusMut.mutate({ id: c.id, action: "honor" })}
                        >
                          <Check className="h-3.5 w-3.5" />
                          {tc("actions.honor")}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={statusMut.isPending}
                          onClick={() => statusMut.mutate({ id: c.id, action: "cancel" })}
                        >
                          <X className="h-3.5 w-3.5" />
                          {tc("actions.cancel")}
                        </Button>
                      </span>
                    )}
                  </li>
                );
              })}
          </ul>
        )}
      </Card>
    </>
  );
}
