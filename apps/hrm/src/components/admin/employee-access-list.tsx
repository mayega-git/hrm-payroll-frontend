"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Info, KeyRound, Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Avatar } from "@ksm/shared/components/ui/avatar";
import { Badge } from "@ksm/shared/components/ui/badge";
import { Button } from "@ksm/shared/components/ui/button";
import { Column, DataTable } from "@ksm/shared/components/ui/data-table";
import { Dialog } from "@ksm/shared/components/ui/dialog";
import { Field, Input } from "@ksm/shared/components/ui/input";
import { apiFetch, BffApiError } from "@ksm/shared/lib/api-client";

type EmployeeAccessRow = {
  id: string;
  matricule: string;
  displayName: string;
  actorId: string;
  status: string;
  hasLogin: boolean;
};

type ProvisionResult = {
  userId: string;
  username: string;
  loginEmail: string;
  recoveryEmail: string;
};

export function EmployeeAccessList() {
  const t = useTranslations("admin.employeeAccess");
  const tErrors = useTranslations("errors");
  const [target, setTarget] = React.useState<EmployeeAccessRow | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "employees"],
    queryFn: () => apiFetch<EmployeeAccessRow[]>("/api/admin/employees"),
  });

  const columns: Column<EmployeeAccessRow>[] = [
    {
      key: "name",
      header: t("columns.employee"),
      cell: (e) => (
        <div className="flex items-center gap-3">
          <Avatar name={e.displayName || e.matricule} size="md" />
          <div className="min-w-0">
            <div className="truncate font-semibold text-ink">{e.displayName || "—"}</div>
            <div className="truncate text-[12px] text-ink-3">{e.matricule}</div>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: t("columns.status"),
      cell: (e) => <Badge tone="gray">{e.status}</Badge>,
    },
    {
      key: "login",
      header: t("columns.login"),
      cell: (e) =>
        e.hasLogin ? (
          <Badge tone="success">{t("hasLogin")}</Badge>
        ) : (
          <Badge tone="gray">{t("noLogin")}</Badge>
        ),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (e) =>
        e.hasLogin ? null : (
          <Button variant="ghost" size="sm" onClick={() => setTarget(e)}>
            <KeyRound className="h-3.5 w-3.5" />
            {t("actions.provision")}
          </Button>
        ),
    },
  ];

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "KSM HRM" }, { label: t("title") }]}
        title={t("title")}
        subtitle={t("subtitle")}
      />

      <div className="mb-5 flex items-start gap-2.5 rounded-[14px] border border-line-soft bg-bg-soft/60 px-4 py-3 text-[12.5px] text-ink-2">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
        <p>{t("hint")}</p>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        </div>
      ) : error ? (
        <div className="rounded-[20px] border border-line bg-white p-10 text-center text-ink-3">
          {error instanceof BffApiError ? error.message : tErrors("unknown")}
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={data ?? []}
          rowKey={(e) => e.id}
          empty={t("empty")}
        />
      )}

      {target && <ProvisionDialog target={target} onClose={() => setTarget(null)} />}
    </>
  );
}

function ProvisionDialog({
  target,
  onClose,
}: {
  target: EmployeeAccessRow;
  onClose: () => void;
}) {
  const t = useTranslations("admin.employeeAccess.provision");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const queryClient = useQueryClient();
  const [email, setEmail] = React.useState("");
  const [result, setResult] = React.useState<ProvisionResult | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch<ProvisionResult>(
        `/api/admin/employees/${target.id}/provision-login`,
        { method: "POST", body: { email: email.trim() } },
      ),
    onSuccess: (data) => {
      setResult(data);
      queryClient.invalidateQueries({ queryKey: ["admin", "employees"] });
    },
    onError: (cause) => {
      toast.error(cause instanceof BffApiError ? cause.message : tErrors("unknown"));
    },
  });

  const canSubmit = email.trim().length > 0 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  return (
    <Dialog
      open
      onClose={onClose}
      size="md"
      title={t("title")}
      subtitle={
        result
          ? t("successHint", { name: target.displayName || target.matricule })
          : t("subtitle", { name: target.displayName || target.matricule })
      }
      footer={
        result ? (
          <Button onClick={onClose}>{t("done")}</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
              {tCommon("actions.cancel")}
            </Button>
            <Button
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending || !canSubmit}
            >
              {mutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <KeyRound className="h-4 w-4" />
              )}
              {t("submit")}
            </Button>
          </>
        )
      }
    >
      {result ? (
        <CredentialsDeliveredNotice username={result.username} loginEmail={result.loginEmail} recoveryEmail={result.recoveryEmail} />
      ) : (
        <Field label={t("emailLabel")} error={!email || canSubmit ? undefined : t("emailInvalid")}>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t("emailPlaceholder")}
            autoFocus
          />
        </Field>
      )}
    </Dialog>
  );
}

function CredentialsDeliveredNotice({
  username,
  loginEmail,
  recoveryEmail,
}: {
  username: string;
  loginEmail: string;
  recoveryEmail: string;
}) {
  return (
    <div className="space-y-3 rounded-[14px] border border-success-500/30 bg-success-50 p-4 text-sm">
      <div className="flex items-start gap-2">
        <Check className="mt-0.5 h-4 w-4 flex-none text-success-600" />
        <p className="text-ink">
          Identifiants envoyés à <strong className="font-mono-tabular">{recoveryEmail}</strong>.
          L&apos;employé doit utiliser le mot de passe temporaire reçu par email et le changer à la première connexion.
        </p>
      </div>
      <dl className="grid grid-cols-[auto,1fr] gap-x-3 gap-y-1 text-[13px]">
        <dt className="text-ink-subtle">Nom d&apos;utilisateur</dt>
        <dd className="font-mono-tabular text-ink">{username}</dd>
        <dt className="text-ink-subtle">Email de connexion</dt>
        <dd className="font-mono-tabular text-ink">{loginEmail}</dd>
      </dl>
    </div>
  );
}
