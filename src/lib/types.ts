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
  title: string;
  note: string | null;
  /** ISO date, YYYY-MM-DD (Gregorian). */
  occurred_on: string;
  created_at: string;
  tag_ids: string[];
}

export type EntryInput = Omit<Entry, "id" | "created_at">;
export type TagInput = Pick<Tag, "name" | "color">;
