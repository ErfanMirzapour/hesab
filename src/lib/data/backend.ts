import type { BalanceCheckpoint, Entry, EntryInput, Tag, TagInput } from "../types";

export interface Backend {
  loadAll(): Promise<{ entries: Entry[]; tags: Tag[]; balanceCheckpoint: BalanceCheckpoint | null }>;
  setBalance(amount: number): Promise<void>;
  createEntry(input: EntryInput): Promise<void>;
  updateEntry(id: string, input: EntryInput): Promise<void>;
  deleteEntry(id: string): Promise<void>;
  createTag(input: TagInput): Promise<Tag>;
  updateTag(id: string, input: TagInput): Promise<void>;
  deleteTag(id: string): Promise<void>;
  /** Moves every entry of `source` to `target`, then deletes `source`. */
  mergeTag(source: string, target: string): Promise<void>;
}

export const LOCAL_MODE =
  process.env.NEXT_PUBLIC_LOCAL_MODE === "1" || !process.env.NEXT_PUBLIC_SUPABASE_URL;
