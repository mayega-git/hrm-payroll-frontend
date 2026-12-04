"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Loader2,
  Search,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  UserCog,
  UserMinus,
  Wallet,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Avatar } from "@ksm/shared/components/ui/avatar";
import { Badge } from "@ksm/shared/components/ui/badge";
import { Button } from "@ksm/shared/components/ui/button";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { Dialog } from "@ksm/shared/components/ui/dialog";
import { IconTile } from "@ksm/shared/components/ui/icon-tile";
import { Input } from "@ksm/shared/components/ui/input";
import { apiFetch, BffApiError } from "@ksm/shared/lib/api-client";
import { cn } from "@ksm/shared/lib/utils";

type Holder = {
  userId: string;
  username: string;
  email: string;
  assignmentId: string;
};

type FunctionRow = {
  code: string;
  roleId: string;
  roleName: string;
  scopeType: string;
  slug: string | null;
  permissionCount: number;
  permissions: string[];
  holders: Holder[];
  multiple: boolean;
};

type Account = { id: string; username: string; email: string; status: string };

type Payload = { functions: FunctionRow[]; accounts: Account[] };

// Management functions (AdminRH, Gestionnaire de paie, Médecin du travail).
const ICONS: Record<string, typeof UserCog> = {
  HR_ADMIN: ShieldCheck,
  PAYROLL_MANAGER: Wallet,
  OCCUPATIONAL_DOCTOR: Stethoscope,
};

const TONES: Record<string, "violet" | "success" | "info" | "gray"> = {
  HR_ADMIN: "violet",
  PAYROLL_MANAGER: "success",
  OCCUPATIONAL_DOCTOR: "info",
};

export function RoleAssignments() {
  const t = useTranslations("admin.roleAssignments");
  const tAdmin = useTranslations("admin");
  const tErrors = useTranslations("errors");
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "role-assignments"],
    queryFn: () => apiFetch<Payload>("/api/admin/role-assignments"),
  });

  const [dialogRole, setDialogRole] = useState<FunctionRow | null>(null);

  const mutation = useMutation({
    mutationFn: (body: { roleId: string; userId: string | null; revokeUserId?: string }) =>
      apiFetch<{ ok: boolean }>("/api/admin/role-assignments", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "role-assignments"] });
      setDialogRole(null);
    },
  });

  const provision = useMutation({
    mutationFn: () => apiFetch("/api/admin/roles/defaults", { method: "POST" }),
    onSuccess: () => {
      toast.success(t("provisioned"));
      queryClient.invalidateQueries({ queryKey: ["admin", "role-assignments"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "roles"] });
    },
    onError: (cause) => toast.error(cause instanceof BffApiError ? cause.message : tErrors("unknown")),
  });

  const functionLabel = (code: string) => ({
    label: t(`functions.${code}.title`),
    description: t(`functions.${code}.description`),
  });

  const assignedCount = data?.functions.filter((f) => f.holders.length > 0).length ?? 0;
  const totalFunctions = data?.functions.length ?? 0;

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "KSM HRM" }, { label: tAdmin("landing.title") }, { label: t("title") }]}
        title={t("title")}
        subtitle={t("subtitle")}
      />

      {isLoading ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        </div>
      ) : error || !data ? (
        <div className="rounded-[20px] border border-line bg-white p-10 text-center text-ink-3">
          {error instanceof BffApiError ? error.message : t("loadError")}
        </div>
      ) : data.functions.length === 0 ? (
        <Card>
          <CardContent padding="lg" className="flex flex-col items-center gap-3 py-12 text-center">
            <IconTile icon={ShieldCheck} tone="orange" size="lg" />
            <div>
              <h3 className="font-display text-[16px] font-bold text-ink">{t("empty.title")}</h3>
              <p className="mt-1 max-w-md text-[13px] text-ink-3">{t("empty.subtitle")}</p>
            </div>
            <Button onClick={() => provision.mutate()} disabled={provision.isPending}>
              {provision.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Sparkles className="h-4 w-4" />
              )}
              {t("empty.provision")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="mb-5 flex flex-wrap items-center gap-3 rounded-[16px] border border-line bg-white px-5 py-4 shadow-xs-brand">
            <div className="flex items-center gap-2.5">
              <IconTile icon={UserCog} tone="orange" size="md" />
              <div>
                <div className="font-display text-[15px] font-bold text-ink">
                  {t("summary.title")}
                </div>
                <div className="text-[12.5px] text-ink-3">
                  {t("summary.coverage", { assigned: assignedCount, total: totalFunctions })}
                </div>
              </div>
            </div>
            <div className="ml-auto flex items-center gap-2 rounded-[10px] bg-bg-soft px-3 py-2 text-[12px] text-ink-2">
              <AlertTriangle className="h-3.5 w-3.5 text-orange-500" />
              {t("summary.rule")}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {data.functions.map((fn) => (
              <FunctionCard
                key={fn.roleId}
                fn={fn}
                label={functionLabel(fn.code).label}
                description={functionLabel(fn.code).description}
                onAssign={() => setDialogRole(fn)}
                onVacate={(revokeUserId) =>
                  mutation.mutate({ roleId: fn.roleId, userId: null, revokeUserId })
                }
                vacatePending={mutation.isPending}
              />
            ))}
          </div>
        </>
      )}

      {dialogRole && (
        <ReassignDialog
          fn={dialogRole}
          accounts={data?.accounts ?? []}
          onClose={() => setDialogRole(null)}
          onConfirm={(userId) => mutation.mutate({ roleId: dialogRole.roleId, userId })}
          pending={mutation.isPending}
          functionLabel={functionLabel(dialogRole.code).label}
        />
      )}
    </>
  );
}

function FunctionCard({
  fn,
  label,
  description,
  onAssign,
  onVacate,
  vacatePending,
}: {
  fn: FunctionRow;
  label: string;
  description: string;
  onAssign: () => void;
  onVacate: (userId?: string) => void;
  vacatePending: boolean;
}) {
  const t = useTranslations("admin.roleAssignments");
  const [showCaps, setShowCaps] = useState(false);
  const holder = fn.holders[0];
  const conflict = !fn.multiple && fn.holders.length > 1;

  return (
    <Card className="h-full">
      <CardContent padding="lg" className="flex h-full flex-col">
        <div className="mb-3 flex items-start gap-3">
          <IconTile icon={ICONS[fn.code] ?? UserCog} tone={TONES[fn.code] ?? "gray"} size="lg" />
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[16px] font-bold tracking-tight text-ink">{label}</h3>
            <p className="mt-0.5 line-clamp-2 text-[12.5px] text-ink-3">{description}</p>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap gap-1.5">
          <Badge tone="gray">{t(`scope.${fn.scopeType}`)}</Badge>
          <Badge tone="info">{t("permissionCount", { count: fn.permissionCount })}</Badge>
        </div>

        {fn.permissions.length > 0 && (
          <div className="mb-3">
            <button
              type="button"
              onClick={() => setShowCaps((v) => !v)}
              className="flex items-center gap-1 text-[12px] font-medium text-orange-700 hover:text-orange-800"
            >
              <ChevronDown
                className={cn("h-3.5 w-3.5 transition-transform", showCaps && "rotate-180")}
              />
              {showCaps ? t("hideCapabilities") : t("capabilities")}
            </button>
            {showCaps && (
              <div className="mt-2 flex max-h-32 flex-wrap gap-1 overflow-y-auto rounded-[10px] border border-line-soft bg-bg-soft/60 p-2">
                {fn.permissions.map((p) => (
                  <span
                    key={p}
                    className="rounded-md border border-line bg-white px-1.5 py-0.5 font-mono-tabular text-[10.5px] text-ink-2"
                  >
                    {p}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-auto rounded-[12px] border border-line-soft bg-bg-soft/60 p-3">
          {fn.multiple && holder ? (
            <ul className="max-h-40 space-y-2 overflow-y-auto">
              {fn.holders.map((h) => (
                <li key={h.assignmentId} className="flex items-center gap-2.5">
                  <Avatar name={h.username} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[13px] font-semibold text-ink">{h.username}</div>
                    <div className="truncate text-[11.5px] text-ink-3">{h.email}</div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onVacate(h.userId)}
                    disabled={vacatePending}
                    aria-label={`${t("vacate")} ${h.username}`}
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          ) : holder ? (
            <div className="flex items-center gap-2.5">
              <Avatar name={holder.username} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-semibold text-ink">{holder.username}</div>
                <div className="truncate text-[11.5px] text-ink-3">{holder.email}</div>
              </div>
              {conflict ? (
                <Badge tone="danger">{t("conflict", { count: fn.holders.length })}</Badge>
              ) : (
                <Badge tone="success">{t("assigned")}</Badge>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[12.5px] text-ink-3">
              <UserMinus className="h-4 w-4 text-ink-4" />
              {t("unassigned")}
            </div>
          )}
        </div>

        <div className="mt-3 flex items-center gap-2">
          <Button
            variant={holder && !fn.multiple ? "secondary" : "primary"}
            size="sm"
            className="flex-1"
            onClick={onAssign}
          >
            <UserCog className="h-3.5 w-3.5" />
            {holder && !fn.multiple ? t("reassign") : t("assign")}
          </Button>
          {holder && !fn.multiple && (
            <Button variant="ghost" size="sm" onClick={() => onVacate()} disabled={vacatePending}>
              <UserMinus className="h-3.5 w-3.5" />
              {t("vacate")}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ReassignDialog({
  fn,
  accounts,
  onClose,
  onConfirm,
  pending,
  functionLabel,
}: {
  fn: FunctionRow;
  accounts: Account[];
  onClose: () => void;
  onConfirm: (userId: string) => void;
  pending: boolean;
  functionLabel: string;
}) {
  const t = useTranslations("admin.roleAssignments");
  const tCommon = useTranslations("common");
  const currentHolderId = fn.multiple ? null : (fn.holders[0]?.userId ?? null);
  const [selected, setSelected] = useState<string | null>(currentHolderId);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const held = new Set(fn.multiple ? fn.holders.map((h) => h.userId) : []);
    const candidates = accounts.filter((a) => !held.has(a.id));
    if (!q) return candidates;
    return candidates.filter(
      (a) => a.username.toLowerCase().includes(q) || a.email.toLowerCase().includes(q),
    );
  }, [accounts, search, fn]);

  return (
    <Dialog
      open
      onClose={onClose}
      size="md"
      title={t("dialog.title", { function: functionLabel })}
      subtitle={t(fn.multiple ? "dialog.subtitleMultiple" : "dialog.subtitle")}
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={pending}>
            {tCommon("actions.cancel")}
          </Button>
          <Button
            onClick={() => selected && onConfirm(selected)}
            disabled={pending || !selected || selected === currentHolderId}
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
            {t("dialog.confirm")}
          </Button>
        </>
      }
    >
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-4" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t("dialog.searchPlaceholder")}
          className="pl-9"
        />
      </div>

      <div className="max-h-[320px] space-y-1.5 overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <p className="py-8 text-center text-[13px] text-ink-3">{t("dialog.noAccounts")}</p>
        ) : (
          filtered.map((a) => {
            const isSelected = selected === a.id;
            const isCurrent = currentHolderId === a.id;
            return (
              <button
                key={a.id}
                type="button"
                onClick={() => setSelected(a.id)}
                className={cn(
                  "flex w-full items-center gap-3 rounded-[12px] border px-3 py-2.5 text-left transition-all",
                  isSelected
                    ? "border-orange-400 bg-orange-50/60 ring-2 ring-orange-500/15"
                    : "border-line bg-white hover:border-line-strong",
                )}
              >
                <Avatar name={a.username} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-semibold text-ink">{a.username}</div>
                  <div className="truncate text-[11.5px] text-ink-3">{a.email}</div>
                </div>
                {isCurrent && <Badge tone="success">{t("dialog.current")}</Badge>}
                {isSelected && !isCurrent && <Check className="h-4 w-4 shrink-0 text-orange-500" />}
              </button>
            );
          })
        )}
      </div>
    </Dialog>
  );
}
