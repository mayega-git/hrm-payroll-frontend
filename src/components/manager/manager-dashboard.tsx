"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarRange, ShieldAlert, Users } from "lucide-react";
import { useTranslations } from "next-intl";

import { AppLink as Link } from "@ksm/shared/components/ui/app-link";
import { Button } from "@ksm/shared/components/ui/button";
import { StatCard, StatCardGrid } from "@ksm/shared/components/ui/stat-card";
import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { apiFetch } from "@ksm/shared/lib/api-client";
import type { EmployeeResponse } from "@ksm/shared/server/ksm/modules/employees";
import type { LeaveResponse } from "@ksm/shared/server/ksm/modules/leaves";

type ComplianceData = {
  contractAlerts: unknown[];
  medicalAlerts: unknown[];
};

export function ManagerDashboard({ title }: { title: string }) {
  const t = useTranslations("manager");
  const month = new Date().toISOString().slice(0, 7);

  const teamQ = useQuery({
    queryKey: ["hrm", "employees", "team"],
    queryFn: () => apiFetch<EmployeeResponse[]>("/api/hrm/employees/team"),
  });
  const leavesQ = useQuery({
    queryKey: ["hrm", "leaves", "team", month],
    queryFn: () => apiFetch<LeaveResponse[]>(`/api/hrm/leaves/team?month=${month}`),
  });
  const complianceQ = useQuery({
    queryKey: ["hrm", "team", "compliance"],
    queryFn: () => apiFetch<ComplianceData>("/api/hrm/team/compliance"),
  });

  const teamSize = teamQ.data?.length ?? 0;
  const pendingLeaves = (leavesQ.data ?? []).filter((l) => l.status === "PENDING").length;
  const alertCount =
    (complianceQ.data?.contractAlerts.length ?? 0) +
    (complianceQ.data?.medicalAlerts.length ?? 0);

  return (
    <>
      <PageHeader title={title} />

      <StatCardGrid className="mb-8">
        <StatCard
          label={t("dashboard.teamSize")}
          value={teamSize}
          tone="orange"
        />
        <StatCard
          label={t("dashboard.pendingLeaves")}
          value={pendingLeaves}
          tone="blue"
        />
        <StatCard
          label={t("dashboard.complianceAlerts")}
          value={alertCount}
          tone={alertCount > 0 ? "red" : "green"}
        />
      </StatCardGrid>

      <div className="flex flex-wrap gap-3">
        <Link href="/manager/team-schedule">
          <Button type="button" variant="secondary">
            <CalendarRange className="h-4 w-4" />
            {t("dashboard.goToSchedule")}
          </Button>
        </Link>
        <Link href="/manager/compliance-alerts">
          <Button type="button" variant="secondary">
            <ShieldAlert className="h-4 w-4" />
            {t("dashboard.goToCompliance")}
          </Button>
        </Link>
      </div>
    </>
  );
}
