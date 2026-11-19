"use client";

import { formatCompact, formatIRT } from "@/lib/format";
import { formatJalali, monthKeyLabel } from "@/lib/jalali";
import { tagPalette } from "@/lib/colors";
import type { SpendingBucket } from "@/lib/dashboard";
import type { Tag } from "@/lib/types";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const INCOME = "#12B76A";
const EXPENSE = "#E5484D";

function Tip({ active, payload, label }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: number }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-md">
      <div className="mb-1 font-semibold">{label ? monthKeyLabel(label) : ""}</div>
      {payload.map((p) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="size-2 rounded-full" style={{ background: p.color }} />
          <span className="text-muted capitalize">{p.name}</span>
          <span className="ml-auto pl-3 font-semibold tabular">{formatIRT(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

export function MonthlyBars({ data }: { data: { key: number; income: number; expense: number }[] }) {
  return (
    <div className="h-[260px] w-full">
      <ResponsiveContainer>
        <BarChart data={data} barGap={4} margin={{ top: 8, right: 0, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#EEF0F3" />
          <XAxis dataKey="key" tickFormatter={(k: number) => monthKeyLabel(k, true)} tickLine={false} axisLine={false} tick={{ fill: "#667085", fontSize: 12 }} />
          <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} width={44} tick={{ fill: "#667085", fontSize: 12 }} />
          <Tooltip content={<Tip />} cursor={{ fill: "#F2F4F7" }} />
          <Bar dataKey="income" name="income" fill={INCOME} radius={[6, 6, 0, 0]} maxBarSize={22} />
          <Bar dataKey="expense" name="expenses" fill={EXPENSE} radius={[6, 6, 0, 0]} maxBarSize={22} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

type SummaryPoint = { label: string; detail: string; value: number };

function SummaryBars({ data, name, signed = false }: { data: SummaryPoint[]; name: string; signed?: boolean }) {
  const points = new Map(data.map((point) => [point.detail, point.label]));
  return (
    <div className="h-52 min-w-0 sm:h-56">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#EEF0F3" />
          <XAxis dataKey="detail" tickFormatter={(key: string) => points.get(key) ?? key} minTickGap={14} interval="preserveStartEnd" tickLine={false} axisLine={false} tick={{ fill: "#667085", fontSize: 11 }} />
          <YAxis allowDecimals={false} tickFormatter={formatCompact} tickLine={false} axisLine={false} width={44} tick={{ fill: "#667085", fontSize: 11 }} />
          <ReferenceLine y={0} stroke="#98A2B3" />
          <Tooltip
            formatter={(value) => formatIRT(Number(value))}
            cursor={{ fill: "#F2F4F7" }}
            contentStyle={{ borderRadius: 10, borderColor: "#E4E7EC", fontSize: 12 }}
          />
          <Bar dataKey="value" name={name} fill={EXPENSE} maxBarSize={36} isAnimationActive={false}>
            {signed ? data.map(({ detail, value }) => <Cell key={detail} fill={value < 0 ? EXPENSE : "#0F766E"} />) : null}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SpendingBars({ data }: { data: SpendingBucket[] }) {
  const points = data.map(({ start, end, expense }) => ({
    label: formatJalali(start, true),
    detail: start === end ? formatJalali(start) : `${formatJalali(start, true)} – ${formatJalali(end)}`,
    value: expense,
  }));
  return <SummaryBars data={points} name="Expenses" />;
}

export function NetCashFlowBars({ data, currentMonth }: { data: { key: number; income: number; expense: number }[]; currentMonth: number }) {
  const points = data.map(({ key, income, expense }) => ({
    label: monthKeyLabel(key, true),
    detail: `${monthKeyLabel(key)}${key === currentMonth ? " to date" : ""}`,
    value: income - expense,
  }));
  return <SummaryBars data={points} name="Net cash flow" signed />;
}

export function TagDonut({ data, tagById }: { data: { tagId: string | null; amount: number }[]; tagById: Map<string, Tag> }) {
  const total = data.reduce((s, d) => s + d.amount, 0);
  const top = data.slice(0, 5);
  const rest = data.slice(5).reduce((s, d) => s + d.amount, 0);
  const rows = [
    ...top.map((d) => {
      const t = d.tagId ? tagById.get(d.tagId) : null;
      return { name: t?.name ?? "untagged", color: t ? tagPalette(t.color).base : "#98A2B3", amount: d.amount };
    }),
    ...(rest > 0 ? [{ name: "other", color: "#D0D5DD", amount: rest }] : []),
  ];
  if (!total) {
    return <div className="flex h-[260px] items-center justify-center text-sm text-muted">No expenses this month yet.</div>;
  }
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row lg:flex-col xl:flex-row">
      <div className="relative size-[180px] shrink-0">
        <ResponsiveContainer>
          <PieChart>
            <Pie data={rows} dataKey="amount" nameKey="name" innerRadius={62} outerRadius={88} paddingAngle={2} stroke="none" isAnimationActive={false}>
              {rows.map((r) => (
                <Cell key={r.name} fill={r.color} />
              ))}
            </Pie>
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-[11px] text-muted">Spent</div>
          <div className="text-sm font-bold tabular">{formatCompact(total)}</div>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-2.5">
        {rows.map((r) => (
          <li key={r.name} className="flex items-center gap-2 text-[13px]">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: r.color }} />
            <span className="truncate">{r.name}</span>
            <span className="ml-auto pl-2 font-semibold tabular whitespace-nowrap">{Math.round((r.amount / total) * 100)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
