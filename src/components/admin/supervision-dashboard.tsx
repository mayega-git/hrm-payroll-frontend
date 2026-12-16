"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowUpRight, FileSearch, ShieldCheck, Stethoscope, UserCog, UserMinus, Users, Wallet } from "lucide-react";
import { useTranslations } from "next-intl";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Badge } from "@ksm/shared/components/ui/badge";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { IconTile } from "@ksm/shared/components/ui/icon-tile";
import { StatCard, StatCardGrid } from "@ksm/shared/components/ui/stat-card";
import { Link } from "@ksm/shared/i18n/navigation";
import { apiFetch } from "@ksm/shared/lib/api-client";
import { formatDateTime, formatNumber } from "@ksm/shared/lib/format";
import type { ManagementAccount } from "@/app/api/admin/management-accounts/route";
import type { AdministrationAudit } from "@ksm/shared/server/ksm/modules/admin";

type FunctionRow = {
  code: string;
  roleName: string;
  holders: Array<{ username: string; email: string }>;
};
type AssignmentsPayload = { functions: FunctionRow[] };

const FUNCTION_ICON: Record<string, typeof ShieldCheck> = {
  HR_ADMIN: ShieldCheck,
  PAYROLL_MANAGER: Wallet,
  OCCUPATIONAL_DOCTOR: Stethoscope,
};
const FUNCTION_TONE: Record<string, "violet" | "success" | "info" | "gray"> = {
  HR_ADMIN: "violet",
  PAYROLL_MANAGER: "success",
  OCCUPATIONAL_DOCTOR: "info",
};

export function SupervisionDashboard() {
  const t = useTranslations("admin");
  const tSup = useTranslations("admin.supervision");
  const tCards = useTranslations("admin.landing.cards");

  const accountsQ = useQuery({
    queryKey: ["admin", "management-accounts"],
    queryFn: () => apiFetch<ManagementAccount[]>("/api/admin/management-accounts"),
  });
  const assignmentsQ = useQuery({
    queryKey: ["admin", "role-assignments"],
    queryFn: () => apiFetch<AssignmentsPayload>("/api/admin/role-assignments"),
  });
  const auditQ = useQuery({
    queryKey: ["admin", "audit", "recent"],
    queryFn: () => apiFetch<AdministrationAudit[]>("/api/admin/audit?limit=8"),
  });
  // Headcount is best-effort: a super admin without the HRM read perimeter gets a 403 → show "—".
  const employeesQ = useQuery({
    queryKey: ["admin", "headcount"],
    queryFn: () => apiFetch<Array<{ id: string }>>("/api/hrm/employees"),
    retry: false,
  });

  const accounts = accountsQ.data ?? [];
  const functions = assignmentsQ.data?.functions ?? [];
  const assigned = functions.filter((f) => f.holders.length > 0).length;
  const total = functions.length;
  const pendingAccess = accounts.filter((a) => a.forcePasswordChange).length;

  const dash = (loading: boolean, value: number | undefined) =>
    loading || value === undefined ? "—" : formatNumber(value);

  return (
    <>
      <PageHeader
        breadcrumb={[{ label: "KSM HRM" }, { label: tSup("title") }]}
        title={tSup("title")}
        subtitle={tSup("subtitle")}
      />

      <StatCardGrid>
        <StatCard
          label={tSup("stats.headcount")}
          value={employeesQ.isError ? "—" : dash(employeesQ.isLoading, employeesQ.data?.length)}
          tone="blue"
        />
        <StatCard
          label={tSup("stats.managementAccounts")}
          value={dash(accountsQ.isLoading, accounts.length)}
          tone="violet"
        />
        <StatCard
          label={tSup("stats.coverage")}
          value={assignmentsQ.isLoading ? "—" : `${assigned}/${total}`}
          tone={total > 0 && assigned === total ? "green" : "amber"}
        />
        <StatCard
          label={tSup("stats.pendingAccess")}
          value={dash(accountsQ.isLoading, pendingAccess)}
          tone={pendingAccess > 0 ? "amber" : "gray"}
        />
      </StatCardGrid>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Function coverage */}
        <Card>
          <CardContent padding="lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-[16px] font-bold tracking-tight text-ink">
                {tSup("coverage.title")}
              </h2>
              <Link
                href="/admin/role-assignments"
                className="flex items-center gap-1 text-[12.5px] font-medium text-orange-700 hover:text-orange-800"
              >
                {tSup("coverage.manage")}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            <div className="flex flex-col gap-2.5">
              {functions.length === 0 ? (
                <p className="py-6 text-center text-[13px] text-ink-3">{tSup("activity.empty")}</p>
              ) : (
                functions.map((fn) => {
                  const holder = fn.holders[0];
                  return (
                    <div
                      key={fn.code}
                      className="flex items-center gap-3 rounded-[12px] border border-line-soft bg-bg-soft/40 p-3"
                    >
                      <IconTile
                        icon={FUNCTION_ICON[fn.code] ?? UserCog}
                        tone={FUNCTION_TONE[fn.code] ?? "gray"}
                        size="md"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="text-[13.5px] font-semibold text-ink">{fn.roleName}</div>
                        {holder ? (
                          <div className="truncate text-[11.5px] text-ink-3">{holder.email}</div>
                        ) : (
                          <div className="text-[11.5px] text-ink-3">{tSup("coverage.vacant")}</div>
                        )}
                      </div>
                      {holder ? (
                        <Badge tone="success">{holder.username}</Badge>
                      ) : (
                        <Badge tone="warning">
                          <UserMinus className="h-3 w-3" />
                          {tSup("coverage.vacant")}
                        </Badge>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recent activity */}
        <Card>
          <CardContent padding="lg">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-display text-[16px] font-bold tracking-tight text-ink">
                {tSup("activity.title")}
              </h2>
              <Link
                href="/admin/audit"
                className="flex items-center gap-1 text-[12.5px] font-medium text-orange-700 hover:text-orange-800"
              >
                {tSup("activity.viewAll")}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
            {auditQ.isLoading ? (
              <p className="py-6 text-center text-[13px] text-ink-3">—</p>
            ) : (auditQ.data ?? []).length === 0 ? (
              <p className="py-6 text-center text-[13px] text-ink-3">{tSup("activity.empty")}</p>
            ) : (
              <ul className="flex flex-col divide-y divide-line-soft">
                {(auditQ.data ?? []).map((a) => (
                  <li key={a.id} className="flex items-start gap-3 py-2.5">
                    <div className="min-w-0 flex-1">
                      <div className="font-mono-tabular text-[12.5px] font-medium text-ink">
                        {a.action}
                      </div>
                      <div className="font-mono-tabular text-[11px] text-ink-3">
                        {a.targetType}
                        {a.targetId ? `/${a.targetId.slice(0, 8)}` : ""}
                      </div>
                    </div>
                    <span className="shrink-0 font-mono-tabular text-[11px] text-ink-3">
                      {formatDateTime(a.occurredAt, "fr")}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Quick links */}
      <div className="mt-5 grid grid-cols-3 gap-4">
        <QuickLink href="/admin/users" icon={Users} tone="violet" title={tCards("users.title")} />
        <QuickLink
          href="/admin/role-assignments"
          icon={UserCog}
          tone="orange"
          title={tCards("roleAssignments.title")}
        />
        <QuickLink href="/admin/audit" icon={FileSearch} tone="warning" title={tCards("audit.title")} />
      </div>
    </>
  );
}

function QuickLink({
  href,
  icon,
  tone,
  title,
}: {
  href: string;
  icon: typeof Users;
  tone: "orange" | "violet" | "warning";
  title: string;
}) {
  return (
    <Link href={href} className="block">
      <Card clickable className="h-full">
        <CardContent padding="lg" className="flex items-center gap-3">
          <IconTile icon={icon} tone={tone} size="md" />
          <span className="font-display text-[14.5px] font-bold tracking-tight text-ink">
            {title}
          </span>
          <ArrowUpRight className="ml-auto h-4 w-4 text-ink-4" />
        </CardContent>
      </Card>
    </Link>
  );
}
