export type Kind = "income" | "expense";

export interface Tag {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface Entry {
  id: string;
  kind: Kind;
  /** Whole toman. */
  amount: number;
  title: string | null;
  /** ISO date, YYYY-MM-DD (Gregorian). */
  occurred_on: string;
  /** Time of day, "HH:MM" (24h), or null when unknown. */
  occurred_time: string | null;
  /** Left out of totals, charts and balances (e.g. debts, transfers between own accounts). */
  excluded: boolean;
  created_at: string;
  tag_ids: string[];
}

export interface BalanceCheckpoint {
  amount: number;
  set_at: string;
}

export type EntryInput = Omit<Entry, "id" | "created_at">;
export type TagInput = Pick<Tag, "name" | "color">;
