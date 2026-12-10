"use client";

import { formatCompact, formatIRT } from "@/lib/format";
import { formatJalali } from "@/lib/jalali";
import type { Bucket, PacePoint } from "@/lib/period";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ComposedChart, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

export const INCOME = "#12B76A";
export const EXPENSE = "#E5484D";
export const BRAND = "#0F766E";
export const PREVIOUS = "#98A2B3";
const GRID = "#EEF0F3";
const AXIS = { fill: "#667085", fontSize: 11 };
const HEIGHT = "h-56 sm:h-64";

type TipRow = { label: string; value: number | string; color?: string; dashed?: boolean };

function TipBox({ title, rows, note }: { title: string; rows: TipRow[]; note?: string }) {
  return (
    <div className="min-w-44 rounded-lg border border-line bg-surface px-3 py-2 text-xs shadow-md">
      <div className="mb-1 font-semibold">{title}</div>
      {rows.map((r) => (
        <div key={r.label} className="flex items-center gap-2 py-0.5">
          {r.color && <span className={`h-0.5 w-3 shrink-0 rounded-full ${r.dashed ? "opacity-60" : ""}`} style={{ background: r.color }} />}
          <span className="text-muted">{r.label}</span>
          <span className="ml-auto pl-3 font-semibold tabular">{typeof r.value === "number" ? formatIRT(r.value) : r.value}</span>
        </div>
      ))}
      {note && <div className="mt-1 text-[11px] text-muted">{note}</div>}
    </div>
  );
}

type TipProps<T> = { active?: boolean; payload?: { payload: T }[] };

/* ---------- Spending pace (cumulative) ---------- */

export function PaceChart({ data, previousLabel }: { data: PacePoint[]; previousLabel: string }) {
  const Tip = ({ active, payload }: TipProps<PacePoint>) => {
    const p = payload?.[0]?.payload;
    if (!active || !p) return null;
    const rows: TipRow[] = [];
    if (p.current != null) rows.push({ label: "Spent so far", value: p.current, color: EXPENSE });
    if (p.projected != null && p.current == null) rows.push({ label: "At this pace", value: p.projected, color: EXPENSE, dashed: true });
    if (p.previous != null) rows.push({ label: previousLabel, value: p.previous, color: PREVIOUS });
    return <TipBox title={`Day ${p.day} · ${formatJalali(p.date)}`} rows={rows} />;
  };
  return (
    <div className={HEIGHT}>
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="date" tickFormatter={(d: string) => formatJalali(d, true)} minTickGap={24} tickLine={false} axisLine={false} tick={AXIS} />
          <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} width={44} tick={AXIS} />
          <Tooltip content={<Tip />} cursor={{ stroke: "#D0D5DD" }} />
          <Line dataKey="previous" stroke={PREVIOUS} strokeWidth={2} dot={false} isAnimationActive={false} />
          <Line dataKey="projected" stroke={EXPENSE} strokeOpacity={0.55} strokeWidth={2} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
          <Line dataKey="current" stroke={EXPENSE} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------- Spending per bucket ---------- */

export function BucketBars({ buckets, average, onSelect }: { buckets: Bucket[]; average: number | null; onSelect?: (b: Bucket) => void }) {
  const data = buckets.map((b) => ({ ...b, value: b.future ? null : b.expense }));
  const Tip = ({ active, payload }: TipProps<Bucket>) => {
    const b = payload?.[0]?.payload;
    if (!active || !b) return null;
    const rows: TipRow[] = [{ label: "Spent", value: b.expense, color: EXPENSE }];
    if (b.income) rows.push({ label: "Income", value: b.income, color: INCOME });
    return <TipBox title={b.detail} rows={rows} note={onSelect ? "Click to see these entries" : undefined} />;
  };
  return (
    <div className={HEIGHT}>
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="label" minTickGap={10} interval="preserveStartEnd" tickLine={false} axisLine={false} tick={AXIS} />
          <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} width={44} tick={AXIS} />
          <Tooltip content={<Tip />} cursor={{ fill: "#F2F4F7" }} />
          {average ? (
            <ReferenceLine y={average} stroke="#667085" strokeDasharray="4 4" label={{ value: `avg ${formatCompact(Math.round(average))}`, position: "insideTopRight", fill: "#667085", fontSize: 11 }} />
          ) : null}
          <Bar
            dataKey="value"
            fill={EXPENSE}
            radius={[4, 4, 0, 0]}
            maxBarSize={32}
            isAnimationActive={false}
            className={onSelect ? "cursor-pointer" : undefined}
            onClick={onSelect ? (_, i) => onSelect(buckets[i]) : undefined}
          >
            {data.map((b) => <Cell key={`${b.start}-${b.label}`} fill={average && (b.value ?? 0) > average * 1.75 ? "#B42318" : EXPENSE} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------- Cash flow over recent periods ---------- */

export interface HistoryPoint { label: string; detail: string; income: number; expense: number; net: number; future: boolean }

export function CashFlowChart({ data, selected, onSelect }: { data: HistoryPoint[]; selected: number; onSelect: (index: number) => void }) {
  const Tip = ({ active, payload }: TipProps<HistoryPoint>) => {
    const p = payload?.[0]?.payload;
    if (!active || !p) return null;
    const rate = p.income ? Math.round((p.net / p.income) * 100) : null;
    return (
      <TipBox
        title={p.detail}
        rows={[
          { label: "Income", value: p.income, color: INCOME },
          { label: "Expenses", value: p.expense, color: EXPENSE },
          { label: "Net", value: p.net, color: BRAND },
          ...(rate != null ? [{ label: "Saved", value: `${rate}%` }] : []),
        ]}
        note="Click to open this period"
      />
    );
  };
  const dim = (i: number) => (i === selected ? 1 : 0.45);
  return (
    <div className={HEIGHT}>
      <ResponsiveContainer>
        <ComposedChart data={data} barGap={2} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS} />
          <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} width={44} tick={AXIS} />
          <ReferenceLine y={0} stroke="#98A2B3" />
          <Tooltip content={<Tip />} cursor={{ fill: "#F2F4F7" }} />
          <Bar dataKey="income" fill={INCOME} radius={[4, 4, 0, 0]} maxBarSize={20} isAnimationActive={false} className="cursor-pointer" onClick={(_, i) => onSelect(i)}>
            {data.map((_, i) => <Cell key={i} fillOpacity={dim(i)} />)}
          </Bar>
          <Bar dataKey="expense" fill={EXPENSE} radius={[4, 4, 0, 0]} maxBarSize={20} isAnimationActive={false} className="cursor-pointer" onClick={(_, i) => onSelect(i)}>
            {data.map((_, i) => <Cell key={i} fillOpacity={dim(i)} />)}
          </Bar>
          <Line dataKey="net" stroke={BRAND} strokeWidth={2} dot={{ r: 3.5, fill: BRAND, strokeWidth: 0 }} activeDot={{ r: 5 }} isAnimationActive={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------- Balance over time ---------- */

export function BalanceChart({ data }: { data: { date: string; balance: number }[] }) {
  const Tip = ({ active, payload }: TipProps<{ date: string; balance: number }>) => {
    const p = payload?.[0]?.payload;
    if (!active || !p) return null;
    return <TipBox title={formatJalali(p.date)} rows={[{ label: "Balance (end of day)", value: p.balance, color: BRAND }]} />;
  };
  const min = Math.min(...data.map((d) => d.balance));
  const max = Math.max(...data.map((d) => d.balance));
  return (
    <div className={HEIGHT}>
      <ResponsiveContainer>
        <AreaChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="balance-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={BRAND} stopOpacity={0.18} />
              <stop offset="100%" stopColor={BRAND} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="date" tickFormatter={(d: string) => formatJalali(d, true)} minTickGap={28} tickLine={false} axisLine={false} tick={AXIS} />
          <YAxis domain={["auto", "auto"]} tickFormatter={formatCompact} tickLine={false} axisLine={false} width={48} tick={AXIS} />
          {min < 0 && max > 0 ? <ReferenceLine y={0} stroke="#98A2B3" /> : null}
          <Tooltip content={<Tip />} cursor={{ stroke: "#D0D5DD" }} />
          <Area dataKey="balance" type="stepAfter" stroke={BRAND} strokeWidth={2} fill="url(#balance-fill)" activeDot={{ r: 4 }} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

/* ---------- Weekday pattern ---------- */

export function WeekdayBars({ data }: { data: { label: string; detail: string; average: number; days: number }[] }) {
  const top = Math.max(...data.map((d) => d.average));
  const Tip = ({ active, payload }: TipProps<(typeof data)[number]>) => {
    const p = payload?.[0]?.payload;
    if (!active || !p) return null;
    return <TipBox title={`${p.detail}s`} rows={[{ label: "Average spent", value: p.average, color: BRAND }]} note={`Across ${p.days} ${p.detail}${p.days === 1 ? "" : "s"}`} />;
  };
  return (
    <div className="h-48 sm:h-52">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="label" tickLine={false} axisLine={false} tick={AXIS} />
          <YAxis tickFormatter={formatCompact} tickLine={false} axisLine={false} width={44} tick={AXIS} />
          <Tooltip content={<Tip />} cursor={{ fill: "#F2F4F7" }} />
          <Bar dataKey="average" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false}>
            {data.map((d) => <Cell key={d.label} fill={d.average === top && top > 0 ? BRAND : "#99C8C2"} />)}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
