import { Check } from "lucide-react";
import { getTranslations } from "next-intl/server";

import { cn } from "@ksm/shared/lib/utils";

/* Hand-built, framed "screenshots" of the real KSM HRM screens — the PayFit move:
 * show the actual product, not an abstract illustration. Pure CSS/SVG, bilingual. */

function WindowChrome({ title }: { title: string }) {
  return (
    <div className="flex items-center gap-2 border-b border-line-soft bg-bg-dim px-4 py-2.5">
      <span className="flex gap-1.5">
        <i className="h-2.5 w-2.5 rounded-full bg-danger-500/45" />
        <i className="h-2.5 w-2.5 rounded-full bg-warning-500/45" />
        <i className="h-2.5 w-2.5 rounded-full bg-success-500/45" />
      </span>
      <span className="mx-auto rounded-md bg-white px-4 py-1 font-mono-tabular text-[10.5px] text-ink-3">
        {title}
      </span>
    </div>
  );
}

function Rail({ active }: { active: number }) {
  return (
    <div className="hidden w-[52px] flex-col items-center gap-2 border-r border-line-soft bg-[linear-gradient(180deg,#FFFFFF_0%,#FCF8EF_100%)] py-3 sm:flex">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/hrm-logo-mark.svg" alt="" className="mb-1 h-8 w-8" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className={cn(
            "h-8 w-8 rounded-[9px]",
            i === active ? "bg-grad-orange opacity-90" : "bg-bg-soft",
          )}
        />
      ))}
    </div>
  );
}

function Initials({ children, tone }: { children: string; tone: string }) {
  return (
    <span
      className={cn(
        "grid h-7 w-7 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white",
        tone,
      )}
    >
      {children}
    </span>
  );
}


const EMP_ROWS = [
  { i: "AN", tone: "bg-grad-orange", name: "Awa Njoya", mat: "MU-0142", dept: "Finance" },
  { i: "JK", tone: "bg-grad-blue", name: "Jean Kamga", mat: "MU-0088", dept: "Opérations" },
  { i: "MT", tone: "bg-grad-violet", name: "Marie Tchoulé", mat: "MU-0203", dept: "RH" },
  { i: "PE", tone: "bg-grad-teal", name: "Paul Eyenga", mat: "MU-0117", dept: "Commercial" },
];

/** The employee directory screen. */
export async function EmployeesScreen() {
  const t = await getTranslations("marketing.screens");
  return (
    <div className="overflow-hidden rounded-[16px] border border-line bg-white shadow-[0_40px_90px_-24px_rgba(15,11,5,0.28)]">
      <WindowChrome title={t("chrome")} />
      <div className="flex">
        <Rail active={0} />
        <div className="min-w-0 flex-1 p-5">
          <div className="border-b border-line pb-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-orange-600">
              {t("employees.kicker")}
            </div>
            <h3 className="mt-1 font-serif text-[20px] font-semibold leading-tight text-ink">
              {t("employees.title")}
            </h3>
          </div>
          <div className="mt-1">
            <div className="grid grid-cols-[1.8fr_1fr] items-center gap-2 border-b border-line-soft py-2 text-[10px] font-semibold uppercase tracking-wider text-ink-4 sm:grid-cols-[1.8fr_1fr_1fr_0.8fr]">
              <span>{t("employees.colName")}</span>
              <span className="hidden sm:block">{t("employees.colMatricule")}</span>
              <span className="hidden sm:block">{t("employees.colDept")}</span>
              <span className="text-right">{t("employees.colStatus")}</span>
            </div>
            {EMP_ROWS.map((r) => (
              <div
                key={r.mat}
                className="grid grid-cols-[1.8fr_1fr] items-center gap-2 border-b border-line-soft py-2.5 sm:grid-cols-[1.8fr_1fr_1fr_0.8fr]"
              >
                <span className="flex items-center gap-2.5">
                  <Initials tone={r.tone}>{r.i}</Initials>
                  <span className="truncate text-[12.5px] font-semibold text-ink">{r.name}</span>
                </span>
                <span className="hidden font-mono-tabular text-[11.5px] text-ink-3 sm:block">
                  {r.mat}
                </span>
                <span className="hidden text-[12px] text-ink-2 sm:block">{r.dept}</span>
                <span className="text-right">
                  <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-[10px] font-semibold text-success-600">
                    <span className="h-1.5 w-1.5 rounded-full bg-success-500" />
                    {t("employees.active")}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const LEAVE_ROWS = [
  { i: "AN", tone: "bg-grad-orange", name: "Awa N.", type: "annual", period: "12 → 23 juin", status: "approved" },
  { i: "JK", tone: "bg-grad-blue", name: "Jean K.", type: "sick", period: "03 → 05 juin", status: "approved" },
  { i: "MT", tone: "bg-grad-violet", name: "Marie T.", type: "annual", period: "01 → 15 juil.", status: "pending" },
  { i: "PE", tone: "bg-grad-teal", name: "Paul E.", type: "special", period: "20 juin", status: "pending" },
] as const;

/** Leave management screen: requests, types, periods, approval status. */
export async function LeaveScreen() {
  const t = await getTranslations("marketing.screens");
  return (
    <div className="overflow-hidden rounded-[16px] border border-line bg-white shadow-[0_40px_90px_-24px_rgba(15,11,5,0.28)]">
      <WindowChrome title={t("chrome")} />
      <div className="flex">
        <Rail active={2} />
        <div className="min-w-0 flex-1 p-5">
          <div className="border-b border-line pb-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-orange-600">
              {t("leave.kicker")}
            </div>
            <h3 className="mt-1 font-serif text-[20px] font-semibold leading-tight text-ink">
              {t("leave.title")}
            </h3>
          </div>
          <div className="mt-1">
            <div className="grid grid-cols-[1.6fr_1fr] items-center gap-2 border-b border-line-soft py-2 text-[10px] font-semibold uppercase tracking-wider text-ink-4 sm:grid-cols-[1.6fr_1.1fr_1fr_0.9fr]">
              <span>{t("leave.colEmp")}</span>
              <span className="hidden sm:block">{t("leave.colType")}</span>
              <span className="hidden sm:block">{t("leave.colPeriod")}</span>
              <span className="text-right">{t("leave.colStatus")}</span>
            </div>
            {LEAVE_ROWS.map((r) => (
              <div
                key={r.name}
                className="grid grid-cols-[1.6fr_1fr] items-center gap-2 border-b border-line-soft py-2.5 sm:grid-cols-[1.6fr_1.1fr_1fr_0.9fr]"
              >
                <span className="flex items-center gap-2.5">
                  <Initials tone={r.tone}>{r.i}</Initials>
                  <span className="truncate text-[12.5px] font-semibold text-ink">{r.name}</span>
                </span>
                <span className="hidden text-[12px] text-ink-2 sm:block">{t(`leave.${r.type}`)}</span>
                <span className="hidden font-mono-tabular text-[11.5px] text-ink-3 sm:block">
                  {r.period}
                </span>
                <span className="text-right">
                  {r.status === "approved" ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-[10px] font-semibold text-success-600">
                      <Check className="h-3 w-3" />
                      {t("leave.approved")}
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 rounded-full bg-warning-50 px-2 py-0.5 text-[10px] font-semibold text-warning-600">
                      <span className="h-1.5 w-1.5 rounded-full bg-warning-500" />
                      {t("leave.pending")}
                    </span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <label className="block">
      <span className="text-[10px] font-semibold uppercase tracking-wider text-ink-4">{label}</span>
      <span className="mt-1 block rounded-[9px] border border-line bg-bg-soft/50 px-3 py-2 text-[12.5px] text-ink">
        {value}
      </span>
    </label>
  );
}

/** Training creation screen: the form to create a course. */
export async function TrainingScreen() {
  const t = await getTranslations("marketing.screens");
  return (
    <div className="overflow-hidden rounded-[16px] border border-line bg-white shadow-[0_40px_90px_-24px_rgba(15,11,5,0.28)]">
      <WindowChrome title={t("chrome")} />
      <div className="flex">
        <Rail active={5} />
        <div className="min-w-0 flex-1 p-5">
          <div className="border-b border-line pb-4">
            <div className="text-[10px] font-semibold uppercase tracking-[0.16em] text-orange-600">
              {t("training.kicker")}
            </div>
            <h3 className="mt-1 font-serif text-[20px] font-semibold leading-tight text-ink">
              {t("training.title")}
            </h3>
          </div>
          <div className="mt-4 flex flex-col gap-3.5">
            <Field label={t("training.f1")} value={t("training.v1")} />
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("training.f2")} value={t("training.v2")} />
              <Field label={t("training.f3")} value={t("training.v3")} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label={t("training.f4")} value={t("training.v4")} />
              <Field label={t("training.f5")} value={t("training.v5")} />
            </div>
            <div className="mt-1 flex justify-end">
              <span className="inline-flex items-center gap-1.5 rounded-[10px] bg-orange-600 px-4 py-2 text-[12.5px] font-semibold text-white">
                <Check className="h-3.5 w-3.5" />
                {t("training.action")}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
