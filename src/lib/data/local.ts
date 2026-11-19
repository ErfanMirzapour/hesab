import type { Backend } from "./backend";
import type { BalanceCheckpoint, Entry, Tag } from "../types";
import { sampleData } from "./sample";

const KEY = "hesab:v1";
type DB = { entries: Entry[]; tags: Tag[]; balanceCheckpoint?: BalanceCheckpoint };

function read(): DB {
  const raw = localStorage.getItem(KEY);
  if (raw) {
    const db = JSON.parse(raw) as DB;
    let hasLegacyNotes = false;
    for (const entry of db.entries) {
      if ("note" in entry) {
        delete entry.note;
        hasLegacyNotes = true;
      }
    }
    if (hasLegacyNotes) write(db);
    return db;
  }
  const db = sampleData();
  write(db);
  return db;
}
function write(db: DB) {
  localStorage.setItem(KEY, JSON.stringify(db));
}
const uid = () => crypto.randomUUID();
const now = () => new Date().toISOString();

/** Browser-only storage, used when Supabase isn't configured. */
export const localBackend: Backend = {
  async loadAll() {
    const db = read();
    // Entries saved before time/exclusion existed lack these fields.
    const entries = db.entries.map((e) => ({ ...e, occurred_time: e.occurred_time ?? null, excluded: !!e.excluded }));
    return { entries, tags: db.tags, balanceCheckpoint: db.balanceCheckpoint ?? null };
  },
  async setBalance(amount) {
    const db = read();
    db.balanceCheckpoint = { amount, set_at: now() };
    write(db);
  },
  async createEntry(input) {
    const db = read();
    db.entries.push({ ...input, id: uid(), created_at: now() });
    write(db);
  },
  async updateEntry(id, input) {
    const db = read();
    db.entries = db.entries.map((e) => (e.id === id ? { ...e, ...input } : e));
    write(db);
  },
  async deleteEntry(id) {
    const db = read();
    db.entries = db.entries.filter((e) => e.id !== id);
    write(db);
  },
  async createTag(input) {
    const db = read();
    if (db.tags.some((t) => t.name.toLowerCase() === input.name.toLowerCase())) {
      throw new Error(`A tag named "${input.name}" already exists`);
    }
    const tag = { ...input, id: uid(), created_at: now() };
    db.tags.push(tag);
    write(db);
    return tag;
  },
  async updateTag(id, input) {
    const db = read();
    if (db.tags.some((t) => t.id !== id && t.name.toLowerCase() === input.name.toLowerCase())) {
      throw new Error(`A tag named "${input.name}" already exists`);
    }
    db.tags = db.tags.map((t) => (t.id === id ? { ...t, ...input } : t));
    write(db);
  },
  async deleteTag(id) {
    const db = read();
    db.tags = db.tags.filter((t) => t.id !== id);
    db.entries = db.entries.map((e) => ({ ...e, tag_ids: e.tag_ids.filter((x) => x !== id) }));
    write(db);
  },
  async mergeTag(source, target) {
    const db = read();
    db.entries = db.entries.map((e) =>
      e.tag_ids.includes(source)
        ? { ...e, tag_ids: [...new Set(e.tag_ids.map((x) => (x === source ? target : x)))] }
        : e,
    );
    db.tags = db.tags.filter((t) => t.id !== source);
    write(db);
  },
};
