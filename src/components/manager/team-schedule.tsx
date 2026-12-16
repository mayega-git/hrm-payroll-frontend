"use client";

import { useQuery } from "@tanstack/react-query";
import {
  eachDayOfInterval,
  endOfMonth,
  format,
  isWeekend,
  isWithinInterval,
  parseISO,
  startOfMonth,
  subMonths,
  addMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Button } from "@ksm/shared/components/ui/button";
import { Card } from "@ksm/shared/components/ui/card";
import { apiFetch } from "@ksm/shared/lib/api-client";
import type { EmployeeResponse, LeaveType } from "@ksm/shared/server/ksm/modules/employees";
import type { LeaveResponse } from "@ksm/shared/server/ksm/modules/leaves";

const LEAVE_COLORS: Record<LeaveType, string> = {
  ANNUAL: "bg-blue-400",
  SICK: "bg-amber-400",
  MATERNITY: "bg-pink-400",
  PATERNITY: "bg-sky-400",
  UNPAID: "bg-gray-400",
  SPECIAL: "bg-purple-400",
};

export function TeamSchedule() {
  const t = useTranslations("manager");
  const locale = useLocale() as "fr" | "en";
  const [month, setMonth] = React.useState(() => new Date().toISOString().slice(0, 7));

  const monthDate = parseISO(`${month}-01`);
  const days = eachDayOfInterval({ start: startOfMonth(monthDate), end: endOfMonth(monthDate) });

  const teamQ = useQuery({
    queryKey: ["hrm", "employees", "team"],
    queryFn: () => apiFetch<EmployeeResponse[]>("/api/hrm/employees/team"),
  });
  const leavesQ = useQuery({
    queryKey: ["hrm", "leaves", "team", month],
    queryFn: () => apiFetch<LeaveResponse[]>(`/api/hrm/leaves/team?month=${month}`),
  });

  const team = teamQ.data ?? [];
  const leaves = leavesQ.data ?? [];

  function getLeaveForDay(employeeId: string, day: Date): LeaveResponse | undefined {
    return leaves.find((l) => {
      if (l.employeeId !== employeeId) return false;
      try {
        return isWithinInterval(day, {
          start: parseISO(l.dateDebut),
          end: parseISO(l.dateFin),
        });
      } catch {
        return false;
      }
    });
  }

  const isLoading = teamQ.isLoading || leavesQ.isLoading;

  return (
    <>
      <PageHeader
        title={t("teamSchedule.title")}
        actions={
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setMonth(format(subMonths(monthDate, 1), "yyyy-MM"))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[120px] text-center text-[14px] font-semibold">
              {format(monthDate, locale === "fr" ? "MMMM yyyy" : "MMMM yyyy")}
            </span>
            <Button
              type="button"
              variant="ghost"
              onClick={() => setMonth(format(addMonths(monthDate, 1), "yyyy-MM"))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      {isLoading ? (
        <div className="grid place-items-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
        </div>
      ) : team.length === 0 ? (
        <Card>
          <div className="px-5 py-10 text-center text-[13px] text-ink-3">
            {t("teamSchedule.empty")}
          </div>
        </Card>
      ) : (
        <div className="overflow-x-auto rounded-[16px] border border-line bg-white">
          <table className="w-full table-fixed border-collapse">
            <thead>
              <tr className="bg-bg-dim">
                <th className="sticky left-0 z-10 w-40 bg-bg-dim px-3 py-2 text-left text-[11px] font-semibold uppercase tracking-wide text-ink-3">
                  {t("teamSchedule.employee")}
                </th>
                {days.map((day) => (
                  <th
                    key={day.toISOString()}
                    className={`w-7 py-2 text-center text-[10px] font-semibold text-ink-3 ${isWeekend(day) ? "bg-bg-dim/80" : ""}`}
                  >
                    {format(day, "d")}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {team.map((emp) => (
                <tr key={emp.id} className="border-t border-line-soft">
                  <td className="sticky left-0 z-10 bg-white px-3 py-1.5">
                    <span className="block max-w-[140px] truncate text-[12.5px] font-medium text-ink">
                      {emp.actorDisplayName ?? emp.matricule}
                    </span>
                  </td>
                  {days.map((day) => {
                    const leave = getLeaveForDay(emp.id, day);
                    const color = leave ? LEAVE_COLORS[leave.type] ?? "bg-orange-400" : "";
                    const opacity = leave?.status === "PENDING" ? "opacity-50" : "";
                    return (
                      <td
                        key={day.toISOString()}
                        className={`h-7 ${isWeekend(day) ? "bg-bg-dim/40" : ""}`}
                        title={leave ? `${leave.type} — ${leave.status}` : undefined}
                      >
                        {leave && (
                          <div className={`mx-0.5 h-5 rounded-sm ${color} ${opacity}`} />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-3">
        {(Object.entries(LEAVE_COLORS) as [LeaveType, string][]).map(([type, color]) => (
          <div key={type} className="flex items-center gap-1.5">
            <div className={`h-3 w-3 rounded-sm ${color}`} />
            <span className="text-[11.5px] text-ink-3">{type}</span>
          </div>
        ))}
        <div className="flex items-center gap-1.5">
          <div className="h-3 w-3 rounded-sm bg-blue-400 opacity-50" />
          <span className="text-[11.5px] text-ink-3">PENDING</span>
        </div>
      </div>
    </>
  );
}
