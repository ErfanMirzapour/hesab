"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { Backend } from "./data/backend";
import { LOCAL_MODE } from "./data/backend";
import { localBackend } from "./data/local";
import { supabaseBackend } from "./data/supabase";
import { currentBalance } from "./stats";
import { createClient } from "./supabase/client";
import type { BalanceCheckpoint, Entry, EntryInput, Tag, TagInput } from "./types";

interface Store {
  entries: Entry[];
  tags: Tag[];
  tagById: Map<string, Tag>;
  balance: number;
  balanceCheckpoint: BalanceCheckpoint | null;
  setBalance(amount: number): Promise<void>;
  loading: boolean;
  error: string | null;
  localMode: boolean;
  createEntry(input: EntryInput): Promise<void>;
  updateEntry(id: string, input: EntryInput): Promise<void>;
  deleteEntry(id: string): Promise<void>;
  createTag(input: TagInput): Promise<Tag>;
  updateTag(id: string, input: TagInput): Promise<void>;
  deleteTag(id: string): Promise<void>;
  mergeTag(source: string, target: string): Promise<void>;
  signOut(): Promise<void>;
  /** When on, entries marked “don’t count” are included in totals, charts and balances. */
  includeExcluded: boolean;
  setIncludeExcluded(v: boolean): void;
  /** Opens the add-entry modal from anywhere. */
  openAdd(): void;
  addOpen: boolean;
  closeAdd(): void;
}

const INCLUDE_EXCLUDED_KEY = "hesab.includeExcluded";

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [backend] = useState<Backend>(() => (LOCAL_MODE ? localBackend : supabaseBackend(createClient())));
  const [entries, setEntries] = useState<Entry[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [balanceCheckpoint, setBalanceCheckpoint] = useState<BalanceCheckpoint | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [includeExcluded, setIncludeExcludedState] = useState(false);

  // Read the saved choice after mount so server and client render the same first paint.
  useEffect(() => {
    try {
      if (localStorage.getItem(INCLUDE_EXCLUDED_KEY) === "1") setIncludeExcludedState(true);
    } catch {}
  }, []);

  const setIncludeExcluded = useCallback((v: boolean) => {
    setIncludeExcludedState(v);
    try {
      localStorage.setItem(INCLUDE_EXCLUDED_KEY, v ? "1" : "0");
    } catch {}
  }, []);

  const reload = useCallback(async () => {
    try {
      const d = await backend.loadAll();
      setEntries(d.entries);
      setTags(d.tags);
      setBalanceCheckpoint(d.balanceCheckpoint);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setLoading(false);
    }
  }, [backend]);

  useEffect(() => {
    reload();
  }, [reload]);

  const store = useMemo<Store>(() => {
    const wrap =
      <A extends unknown[], R>(fn: (...a: A) => Promise<R>) =>
      async (...a: A) => {
        const r = await fn(...a);
        await reload();
        return r;
      };
    return {
      entries,
      tags,
      tagById: new Map(tags.map((t) => [t.id, t])),
      balance: currentBalance(entries, balanceCheckpoint, includeExcluded),
      balanceCheckpoint,
      setBalance: wrap(backend.setBalance),
      loading,
      error,
      localMode: LOCAL_MODE,
      createEntry: wrap(backend.createEntry),
      updateEntry: wrap(backend.updateEntry),
      deleteEntry: wrap(backend.deleteEntry),
      createTag: wrap(backend.createTag),
      updateTag: wrap(backend.updateTag),
      deleteTag: wrap(backend.deleteTag),
      mergeTag: wrap(backend.mergeTag),
      async signOut() {
        if (LOCAL_MODE) return;
        await createClient().auth.signOut();
        window.location.href = "/login";
      },
      includeExcluded,
      setIncludeExcluded,
      openAdd: () => setAddOpen(true),
      closeAdd: () => setAddOpen(false),
      addOpen,
    };
  }, [entries, tags, balanceCheckpoint, loading, error, backend, reload, addOpen, includeExcluded, setIncludeExcluded]);

  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore outside StoreProvider");
  return s;
}
