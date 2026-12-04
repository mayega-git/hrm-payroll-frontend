"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, XCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";

import { Badge } from "@ksm/shared/components/ui/badge";
import { Button } from "@ksm/shared/components/ui/button";
import { Card } from "@ksm/shared/components/ui/card";
import { Dialog } from "@ksm/shared/components/ui/dialog";
import { Field, Textarea } from "@ksm/shared/components/ui/input";
import { useCan } from "@ksm/shared/hooks/use-can";
import { apiFetch, BffApiError } from "@ksm/shared/lib/api-client";
import { trainingRequestStatusTone } from "@ksm/shared/lib/training-status";
import type { TrainingRequestResponse } from "@ksm/shared/server/ksm/modules/trainings";

export function TrainingRequestsPanel() {
  const t = useTranslations("trainings");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const queryClient = useQueryClient();
  const canManage = useCan("hrm:training:manage");
  const [rejectTarget, setRejectTarget] = React.useState<string | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");

  const query = useQuery({
    queryKey: ["hrm", "training-requests", "pending"],
    queryFn: () =>
      apiFetch<TrainingRequestResponse[]>("/api/hrm/trainings/requests?status=PENDING"),
    enabled: canManage,
  });

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["hrm", "training-requests"] });

  function handleError(cause: unknown) {
    if (cause instanceof BffApiError) toast.error(cause.message);
    else toast.error(tErrors("unknown"));
  }

  const approveM = useMutation({
    mutationFn: (id: string) =>
      apiFetch(`/api/hrm/trainings/requests/${id}/approve`, { method: "POST" }),
    onSuccess: () => {
      toast.success(t("requests.approveSuccess"));
      invalidate();
    },
    onError: handleError,
  });

  const rejectM = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiFetch(`/api/hrm/trainings/requests/${id}/reject`, {
        method: "POST",
        body: { reason },
      }),
    onSuccess: () => {
      toast.success(t("requests.rejectSuccess"));
      setRejectTarget(null);
      setRejectReason("");
      invalidate();
    },
    onError: handleError,
  });

  if (!canManage) return null;

  const requests = query.data ?? [];
  const pending = requests.filter((r) => r.status === "PENDING");

  if (query.isLoading) {
    return (
      <div className="mb-6 grid place-items-center py-10">
        <Loader2 className="h-6 w-6 animate-spin text-orange-500" />
      </div>
    );
  }

  if (pending.length === 0) return null;

  return (
    <>
      <div className="mb-3 text-[13px] font-bold tracking-tight text-ink">
        {t("requests.title")}
        <span className="ml-2 rounded-full bg-orange-100 px-2 py-0.5 text-[11px] font-semibold text-orange-700">
          {pending.length}
        </span>
      </div>
      <Card className="mb-6">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-bg-dim">
              <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                {t("requests.employee")}
              </th>
              <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                {t("requests.training")}
              </th>
              <th className="px-3 py-3 text-left text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                {t("requests.status")}
              </th>
              <th className="px-3 py-3 text-right text-[11px] font-semibold uppercase tracking-wider text-ink-3">
                {tCommon("actions.label")}
              </th>
            </tr>
          </thead>
          <tbody>
            {pending.map((req) => (
              <tr key={req.id} className="border-t border-line-soft">
                <td className="px-5 py-3 text-[13px] font-medium text-ink">
                  {req.employeeId.slice(0, 8)}…
                </td>
                <td className="px-3 py-3 text-[13px] text-ink-2">
                  {req.trainingId.slice(0, 8)}…
                </td>
                <td className="px-3 py-3">
                  <Badge tone={trainingRequestStatusTone(req.status)}>
                    {t(`requestStatus.${req.status}`)}
                  </Badge>
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => approveM.mutate(req.id)}
                      disabled={approveM.isPending}
                    >
                      {approveM.isPending && approveM.variables === req.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      {t("requests.approve")}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setRejectTarget(req.id)}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      {t("requests.reject")}
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      <Dialog
        open={rejectTarget !== null}
        onClose={() => {
          setRejectTarget(null);
          setRejectReason("");
        }}
        title={t("requests.reject")}
        footer={
          <>
            <Button
              type="button"
              variant="ghost"
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
              }}
            >
              {tCommon("actions.cancel")}
            </Button>
            <Button
              type="button"
              disabled={!rejectReason.trim() || rejectM.isPending}
              onClick={() => {
                if (rejectTarget) {
                  rejectM.mutate({ id: rejectTarget, reason: rejectReason });
                }
              }}
            >
              {rejectM.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <XCircle className="h-4 w-4" />
              )}
              {t("requests.reject")}
            </Button>
          </>
        }
      >
        <Field label={t("requests.rejectReason")}>
          <Textarea
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            rows={3}
          />
        </Field>
      </Dialog>
    </>
  );
}
