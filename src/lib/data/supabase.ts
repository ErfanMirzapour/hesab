import type { SupabaseClient } from "@supabase/supabase-js";
import type { Backend } from "./backend";
import type { Entry, EntryInput, Tag } from "../types";

type EntryRow = Omit<Entry, "tag_ids"> & { entry_tags: { tag_id: string }[] };

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}

export function supabaseBackend(sb: SupabaseClient): Backend {
  async function setTags(entryId: string, tagIds: string[]) {
    check(await sb.from("entry_tags").delete().eq("entry_id", entryId));
    if (tagIds.length) {
      check(await sb.from("entry_tags").insert(tagIds.map((tag_id) => ({ entry_id: entryId, tag_id }))));
    }
  }
  function row(input: EntryInput) {
    const { tag_ids: _ignored, ...rest } = input;
    void _ignored;
    return rest;
  }
  return {
    async loadAll() {
      const [e, t] = await Promise.all([
        sb.from("entries").select("id,kind,amount,title,note,occurred_on,occurred_time,excluded,created_at,entry_tags(tag_id)").order("occurred_on", { ascending: false }),
        sb.from("tags").select("id,name,color,created_at").order("name"),
      ]);
      const entries = (check(e) as EntryRow[]).map(({ entry_tags, ...r }) => ({
        ...r,
        amount: Number(r.amount),
        // Postgres returns "HH:MM:SS".
        occurred_time: r.occurred_time ? r.occurred_time.slice(0, 5) : null,
        tag_ids: entry_tags.map((x) => x.tag_id),
      }));
      return { entries, tags: check(t) as Tag[] };
    },
    async createEntry(input) {
      const created = check(await sb.from("entries").insert(row(input)).select("id").single()) as { id: string };
      await setTags(created.id, input.tag_ids);
    },
    async updateEntry(id, input) {
      check(await sb.from("entries").update(row(input)).eq("id", id));
      await setTags(id, input.tag_ids);
    },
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
