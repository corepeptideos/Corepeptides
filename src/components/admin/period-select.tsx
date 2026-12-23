import { NativeSelect } from "@/components/admin/native-select";
import { monthRange } from "@/lib/format";

export type Period = "month" | "last-month" | "year" | "all";

export function periodRange(period: Period): { from: string | null; to: string | null } {
  const now = new Date();
  if (period === "month") return monthRange(now);
  if (period === "last-month") return monthRange(new Date(now.getFullYear(), now.getMonth() - 1, 1));
  if (period === "year") return { from: `${now.getFullYear()}-01-01`, to: `${now.getFullYear()}-12-31` };
  return { from: null, to: null };
}

export function PeriodSelect({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  return (
    <NativeSelect className="w-44" value={value} onChange={(e) => onChange(e.target.value as Period)} aria-label="Período">
      <option value="month">Este mês</option>
      <option value="last-month">Mês passado</option>
      <option value="year">Este ano</option>
      <option value="all">Todo o período</option>
    </NativeSelect>
  );
}

/** RPC arguments for a period, omitting open ends (exactOptionalPropertyTypes-friendly). */
export function rangeArgs(from: string | null, to: string | null): { p_from?: string; p_to?: string } {
  return { ...(from ? { p_from: from } : {}), ...(to ? { p_to: to } : {}) };
}
