"use client";

import { ChevronDown } from "lucide-react";
import { JALALI_MONTHS, isoToJalali, jalaliToIso, monthLength, todayIso } from "@/lib/jalali";

/** Day / month / year selects in the Jalali calendar; value is a Gregorian ISO date. */
export function JalaliDateField({ value, onChange, id, minYear, maxYear }: { value: string; onChange: (iso: string) => void; id?: string; minYear?: number; maxYear?: number }) {
  const { jy, jm, jd } = isoToJalali(value);
  const thisYear = isoToJalali(todayIso()).jy;
  const firstYear = Math.min(thisYear - 6, jy, minYear ?? jy);
  const lastYear = Math.max(thisYear + 1, jy, maxYear ?? jy);
  const years = Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);
  const days = monthLength(jy, jm);
  const set = (y: number, m: number, d: number) => onChange(jalaliToIso({ jy: y, jm: m, jd: Math.min(d, monthLength(y, m)) }));
  const sel = "field appearance-none pr-8";
  return (
    <div className="flex gap-2">
      <div className="relative w-[72px]">
        <select id={id} aria-label="Day" className={`${sel}`} value={jd} onChange={(e) => set(jy, jm, +e.target.value)}>
          {Array.from({ length: days }, (_, i) => (
            <option key={i} value={i + 1}>{i + 1}</option>
          ))}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-muted" />
      </div>
      <div className="relative flex-1">
        <select aria-label="Month" className={`${sel}`} value={jm} onChange={(e) => set(jy, +e.target.value, jd)}>
          {JALALI_MONTHS.map((m, i) => (
            <option key={m} value={i + 1}>{m}</option>
          ))}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-muted" />
      </div>
      <div className="relative w-[88px]">
        <select aria-label="Year" className={`${sel}`} value={jy} onChange={(e) => set(+e.target.value, jm, jd)}>
          {years.map((y) => (
            <option key={y} value={y}>{y}</option>
          ))}
        </select>
        <ChevronDown size={14} className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-muted" />
      </div>
    </div>
  );
}
