import type { SupabaseClient } from "@supabase/supabase-js";
import type { Backend } from "./backend";
import type { BalanceCheckpoint, Entry, EntryInput, Tag } from "../types";

type EntryRow = Omit<Entry, "tag_ids"> & { entry_tags: { tag_id: string }[] };

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export function supabaseBackend(sb: SupabaseClient): Backend {
  async function saveEntry(id: string | null, input: EntryInput) {
    check(await sb.rpc("save_entry", { entry_id: id, entry_data: input }));
  }
  async function pages<T>(query: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
    const result: T[] = [];
    const size = 500;
    for (let from = 0; ; from += size) {
      const rows = check(await query(from, from + size - 1)) ?? [];
      result.push(...rows);
      if (rows.length < size) return result;
    }
  }
  return {
    async loadAll() {
      const [entries, tags, checkpoint] = await Promise.all([
        pages<EntryRow>((from, to) => sb.from("entries").select("id,kind,amount,title,occurred_on,occurred_time,excluded,created_at,entry_tags(tag_id)").order("occurred_on", { ascending: false }).order("id").range(from, to)),
        pages<Tag>((from, to) => sb.from("tags").select("id,name,color,created_at").order("name").order("id").range(from, to)),
        sb.from("balance_checkpoints").select("amount,set_at").maybeSingle<BalanceCheckpoint>(),
      ]);
      const balanceCheckpoint = check(checkpoint);
      return { entries: entries.map(({ entry_tags, ...r }) => ({ ...r, amount: Number(r.amount), occurred_time: r.occurred_time ? r.occurred_time.slice(0, 5) : null, tag_ids: entry_tags.map((x) => x.tag_id) })), tags, balanceCheckpoint: balanceCheckpoint && { ...balanceCheckpoint, amount: Number(balanceCheckpoint.amount) } };
    },
    async setBalance(amount) {
      check(await sb.rpc("set_balance", { new_amount: amount }));
    },
    async createEntry(input) { await saveEntry(null, input); },
    async updateEntry(id, input) { await saveEntry(id, input); },
    async deleteEntry(id) {
      check(await sb.from("entries").delete().eq("id", id));
    },
    async createTag(input) {
      return check(await sb.from("tags").insert(input).select("id,name,color,created_at").single()) as Tag;
    },
    async updateTag(id, input) {
      check(await sb.from("tags").update(input).eq("id", id));
    },
    async deleteTag(id) {
      check(await sb.from("tags").delete().eq("id", id));
    },
    async mergeTag(source, target) {
      check(await sb.rpc("merge_tag", { source, target }));
    },
  };
}
