"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Check,
  Copy,
  Info,
  KeyRound,
  Loader2,
  Plus,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
  Wallet,
} from "lucide-react";
import { useTranslations } from "next-intl";
import * as React from "react";
import { toast } from "sonner";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Avatar } from "@ksm/shared/components/ui/avatar";
import { Badge } from "@ksm/shared/components/ui/badge";
import { Button } from "@ksm/shared/components/ui/button";
import { Column, DataTable } from "@ksm/shared/components/ui/data-table";
import { Dialog } from "@ksm/shared/components/ui/dialog";
import { Link } from "@ksm/shared/i18n/navigation";
import { apiFetch, BffApiError } from "@ksm/shared/lib/api-client";
import { formatDate } from "@ksm/shared/lib/format";
import type { ManagementAccount } from "@/app/api/admin/management-accounts/route";
import type { AdminResetPasswordResult } from "@ksm/shared/server/ksm/modules/users";

const FUNCTION_TONE: Record<string, "violet" | "success" | "info" | "gray"> = {
  HR_ADMIN: "violet",
  PAYROLL_MANAGER: "success",
  OCCUPATIONAL_DOCTOR: "info",
};

const FUNCTION_ICON: Record<string, typeof ShieldCheck> = {
  HR_ADMIN: ShieldCheck,
  PAYROLL_MANAGER: Wallet,
  OCCUPATIONAL_DOCTOR: Stethoscope,
};

export function ManagementAccountsList() {
  const t = useTranslations("admin");
  const tAcc = useTranslations("admin.managementAccounts");
  const tCommon = useTranslations("common");
  const [resetTarget, setResetTarget] = React.useState<ManagementAccount | null>(null);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "management-accounts"],
    queryFn: () => apiFetch<ManagementAccount[]>("/api/admin/management-accounts"),
  });

  const columns: Column<ManagementAccount>[] = [
    {
      key: "name",
      header: tAcc("columns.account"),
      cell: (a) => (
        <div className="flex items-center gap-3">
          <Avatar name={a.username} size="md" />
          <div className="min-w-0">
            <div className="truncate font-semibold text-ink">{a.username}</div>
            <div className="truncate text-[12px] text-ink-3">{a.email}</div>
          </div>
        </div>
      ),
    },
    {
      key: "function",
      header: tAcc("columns.function"),
      cell: (a) => (
        <div className="flex flex-wrap gap-1.5">
          {a.functions.map((fn) => {
            const Icon = FUNCTION_ICON[fn.code] ?? ShieldCheck;
            return (
              <Badge key={fn.roleId} tone={FUNCTION_TONE[fn.code] ?? "gray"}>
                <Icon className="h-3 w-3" />
                {fn.name}
              </Badge>
            );
          })}
        </div>
      ),
    },
    {
      key: "status",
      header: tAcc("columns.status"),
      cell: (a) =>
        a.forcePasswordChange ? (
          <Badge tone="warning">
            <KeyRound className="h-3 w-3" />
            {tAcc("status.pendingPassword")}
          </Badge>
        ) : a.status === "ACTIVE" ? (
          <Badge tone="success">{tCommon("status.active")}</Badge>
        ) : (
          <Badge tone="gray">{a.status}</Badge>
        ),
    },
    {
      key: "createdAt",
      header: tAcc("columns.createdAt"),
      cell: (a) => formatDate(a.createdAt, { locale: "fr" }),
    },
    {
      key: "actions",
      header: "",
      className: "text-right",
      cell: (a) => (
        <Button variant="ghost" size="sm" onClick={() => setResetTarget(a)}>
          <RotateCcw className="h-3.5 w-3.5" />
          {tAcc("actions.regenerate")}
        </Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "KSM HRM" }, { label: t("landing.title") }, { label: tAcc("title") }]}
        title={tAcc("title")}
        subtitle={tAcc("subtitle")}
        actions={
          <Link href="/admin/users/new">
            <Button>
              <Plus className="h-4 w-4" />
              {tAcc("new")}
            </Button>
          </Link>
        }
      />

      <div className="mb-5 flex items-start gap-2.5 rounded-[14px] border border-line-soft bg-bg-soft/60 px-4 py-3 text-[12.5px] text-ink-2">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-orange-500" />
        <p>{tAcc("employeeHint")}</p>
      </div>

      {isLoading ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        </div>
      ) : error ? (
        <div className="rounded-[20px] border border-line bg-white p-10 text-center text-ink-3">
          {error instanceof BffApiError ? error.message : tAcc("loadError")}
        </div>
      ) : (
        <DataTable
          columns={columns}
          data={data ?? []}
          rowKey={(a) => a.id}
          empty={tAcc("empty")}
        />
      )}

      {resetTarget && (
        <ResetCredentialsDialog account={resetTarget} onClose={() => setResetTarget(null)} />
      )}
    </>
  );
}

function ResetCredentialsDialog({
  account,
  onClose,
}: {
  account: ManagementAccount;
  onClose: () => void;
}) {
  const t = useTranslations("admin.managementAccounts.reset");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const queryClient = useQueryClient();
  const [result, setResult] = React.useState<AdminResetPasswordResult | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      apiFetch<AdminResetPasswordResult>(
        `/api/admin/management-accounts/${account.id}/reset-password`,
        { method: "POST" },
      ),
    onSuccess: (data) => {
      setResult(data);
      queryClient.invalidateQueries({ queryKey: ["admin", "management-accounts"] });
    },
    onError: (cause) => {
      toast.error(cause instanceof BffApiError ? cause.message : tErrors("unknown"));
    },
  });

  return (
    <Dialog
      open
      onClose={onClose}
      size="md"
      title={t("title")}
      subtitle={result ? t("successHint", { name: account.username }) : t("subtitle", { name: account.username })}
      footer={
        result ? (
          <Button onClick={onClose}>{t("done")}</Button>
        ) : (
          <>
            <Button variant="ghost" onClick={onClose} disabled={mutation.isPending}>
              {tCommon("actions.cancel")}
            </Button>
            <Button onClick={() => mutation.mutate()} disabled={mutation.isPending}>
              {mutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RotateCcw className="h-4 w-4" />
              )}
              {t("confirm")}
            </Button>
          </>
        )
      }
    >
      {result ? (
        <PasswordReveal value={result.temporaryPassword} />
      ) : (
        <p className="text-[13.5px] text-ink-2">{t("warning")}</p>
      )}
    </Dialog>
  );
}

function PasswordReveal({ value }: { value: string }) {
  const t = useTranslations("admin.managementAccounts.reset");
  const [copied, setCopied] = React.useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignored
    }
  }
  return (
    <div className="flex items-center gap-3 rounded-[14px] border border-warning-500/30 bg-warning-50 p-4">
      <code className="flex-1 font-mono-tabular text-[15px] font-semibold tracking-wider text-ink">
        {value}
      </code>
      <Button type="button" size="sm" variant="secondary" onClick={copy}>
        {copied ? (
          <>
            <Check className="h-4 w-4" />
            {t("copied")}
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            {t("copy")}
          </>
        )}
      </Button>
    </div>
  );
}
