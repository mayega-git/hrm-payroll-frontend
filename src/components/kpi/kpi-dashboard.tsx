"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  Loader2,
  Plus,
  TrendingUp,
  Users,
  Wallet,
} from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import * as React from "react";

import { PageHeader } from "@ksm/shared/components/shell/page-header";
import { Button } from "@ksm/shared/components/ui/button";
import { Card, CardContent } from "@ksm/shared/components/ui/card";
import { useCan } from "@ksm/shared/hooks/use-can";
import { apiFetch } from "@ksm/shared/lib/api-client";
import { formatDate } from "@ksm/shared/lib/format";
import type {
  CreateRhKpiSnapshotRequest,
  RhKpiSnapshotResponse,
} from "@ksm/shared/server/ksm/modules/kpi";

type Props = { variant?: "kpi" | "analytics" };

function formatPct(v: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: "percent",
    maximumFractionDigits: 1,
  }).format(v);
}

function formatMoney(v: number, locale: string): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: "XAF",
    maximumFractionDigits: 0,
  }).format(v);
}

function currentPeriod(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export function KpiDashboard({ variant = "kpi" }: Props) {
  const t = useTranslations("kpi");
  const locale = useLocale() as "fr" | "en";
  const canCreate = useCan("hrm:kpi:create");
  const qc = useQueryClient();
  const [showForm, setShowForm] = React.useState(false);

  const query = useQuery({
    queryKey: ["hrm", "kpi"],
    queryFn: () => apiFetch<RhKpiSnapshotResponse[]>("/api/hrm/kpi"),
    refetchInterval: 60_000,
  });

  const create = useMutation({
    mutationFn: (body: CreateRhKpiSnapshotRequest) =>
      apiFetch<RhKpiSnapshotResponse>("/api/hrm/kpi", {
        method: "POST",
        body,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["hrm", "kpi"] });
      setShowForm(false);
    },
  });

  const snapshots = React.useMemo(
    () =>
      [...(query.data ?? [])].sort((a, b) =>
        b.periode.localeCompare(a.periode),
      ),
    [query.data],
  );

  const latest = snapshots[0] ?? null;

  return (
    <div className="flex flex-1 flex-col gap-4 p-4 md:p-6">
      <PageHeader
        title={t(variant === "analytics" ? "analytics.title" : "title")}
        subtitle={t(
          variant === "analytics" ? "analytics.subtitle" : "subtitle",
        )}
        actions={
          canCreate ? (
            <Button
              size="sm"
              onClick={() => setShowForm((s) => !s)}
              disabled={create.isPending}
            >
              <Plus className="size-4" />
              {t("actions.new")}
            </Button>
          ) : null
        }
      />

      {showForm && canCreate ? (
        <SnapshotForm
          busy={create.isPending}
          onSubmit={(body) => create.mutate(body)}
          onCancel={() => setShowForm(false)}
        />
      ) : null}

      {query.isLoading ? (
        <div className="flex items-center gap-2 text-sm text-ink-3">
          <Loader2 className="size-4 animate-spin" /> {t("loading")}
        </div>
      ) : null}

      {!query.isLoading && snapshots.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 p-8 text-center">
            <BarChart3 className="size-10 text-ink-3" />
            <p className="text-sm font-medium">{t("empty.title")}</p>
            <p className="text-xs text-ink-3">{t("empty.subtitle")}</p>
          </CardContent>
        </Card>
      ) : null}

      {latest ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <KpiCard
            icon={Users}
            label={t("metric.headcount")}
            value={`${latest.effectifActif} / ${latest.effectifTotal}`}
          />
          <KpiCard
            icon={TrendingUp}
            label={t("metric.turnover")}
            value={formatPct(latest.tauxTurnover, locale)}
          />
          <KpiCard
            icon={BarChart3}
            label={t("metric.absenteeism")}
            value={formatPct(latest.tauxAbsenteisme, locale)}
          />
          <KpiCard
            icon={Wallet}
            label={t("metric.payrollMass")}
            value={formatMoney(latest.masseSalariale, locale)}
          />
        </div>
      ) : null}

      {snapshots.length > 0 ? (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="border-b text-left text-xs uppercase text-ink-3">
                  <tr>
                    <th className="px-3 py-2">{t("table.period")}</th>
                    <th className="px-3 py-2">{t("table.headcount")}</th>
                    <th className="px-3 py-2">{t("table.turnover")}</th>
                    <th className="px-3 py-2">{t("table.absenteeism")}</th>
                    <th className="px-3 py-2">{t("table.payrollMass")}</th>
                    <th className="px-3 py-2">{t("table.skills")}</th>
                    <th className="px-3 py-2">{t("table.capturedAt")}</th>
                  </tr>
                </thead>
                <tbody>
                  {snapshots.map((s) => (
                    <tr key={s.id} className="border-b last:border-0">
                      <td className="px-3 py-2 font-medium">{s.periode}</td>
                      <td className="px-3 py-2">
                        {s.effectifActif} / {s.effectifTotal}
                      </td>
                      <td className="px-3 py-2">
                        {formatPct(s.tauxTurnover, locale)}
                      </td>
                      <td className="px-3 py-2">
                        {formatPct(s.tauxAbsenteisme, locale)}
                      </td>
                      <td className="px-3 py-2">
                        {formatMoney(s.masseSalariale, locale)}
                      </td>
                      <td className="px-3 py-2">
                        {formatPct(s.couvertureCompetences, locale)}
                      </td>
                      <td className="px-3 py-2 text-ink-3">
                        {formatDate(s.createdAt, { locale })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function KpiCard({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <Card>
      <CardContent className="flex items-center gap-3 p-4">
        <Icon className="size-5 text-ink-3" />
        <div>
          <div className="text-xs text-ink-3">{label}</div>
          <div className="text-lg font-semibold">{value}</div>
        </div>
      </CardContent>
    </Card>
  );
}

function SnapshotForm({
  busy,
  onSubmit,
  onCancel,
}: {
  busy: boolean;
  onSubmit: (body: CreateRhKpiSnapshotRequest) => void;
  onCancel: () => void;
}) {
  const t = useTranslations("kpi");
  const [form, setForm] = React.useState<CreateRhKpiSnapshotRequest>({
    periode: currentPeriod(),
    effectifTotal: 0,
    effectifActif: 0,
    tauxTurnover: 0,
    tauxAbsenteisme: 0,
    masseSalariale: 0,
    couvertureCompetences: 0,
  });

  return (
    <Card>
      <CardContent className="p-4">
        <form
          className="grid grid-cols-1 gap-3 md:grid-cols-4"
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit(form);
          }}
        >
          <Field
            label={t("field.period")}
            type="month"
            value={form.periode}
            onChange={(v) => setForm({ ...form, periode: v })}
          />
          <Field
            label={t("field.headcountTotal")}
            type="number"
            value={String(form.effectifTotal)}
            onChange={(v) => setForm({ ...form, effectifTotal: Number(v) })}
          />
          <Field
            label={t("field.headcountActive")}
            type="number"
            value={String(form.effectifActif)}
            onChange={(v) => setForm({ ...form, effectifActif: Number(v) })}
          />
          <Field
            label={t("field.turnover")}
            type="number"
            step="0.001"
            value={String(form.tauxTurnover)}
            onChange={(v) => setForm({ ...form, tauxTurnover: Number(v) })}
          />
          <Field
            label={t("field.absenteeism")}
            type="number"
            step="0.001"
            value={String(form.tauxAbsenteisme)}
            onChange={(v) => setForm({ ...form, tauxAbsenteisme: Number(v) })}
          />
          <Field
            label={t("field.payrollMass")}
            type="number"
            value={String(form.masseSalariale)}
            onChange={(v) => setForm({ ...form, masseSalariale: Number(v) })}
          />
          <Field
            label={t("field.skills")}
            type="number"
            step="0.001"
            value={String(form.couvertureCompetences)}
            onChange={(v) =>
              setForm({ ...form, couvertureCompetences: Number(v) })
            }
          />
          <div className="flex items-end gap-2 md:col-span-4">
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Plus className="size-4" />
              )}
              {t("actions.save")}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onCancel}
            >
              {t("actions.cancel")}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

function Field({
  label,
  type,
  step,
  value,
  onChange,
}: {
  label: string;
  type: string;
  step?: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <label className="flex flex-col gap-1 text-xs">
      <span className="text-ink-3">{label}</span>
      <input
        className="rounded-md border px-2 py-1 text-sm"
        type={type}
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        required
      />
    </label>
  );
}
