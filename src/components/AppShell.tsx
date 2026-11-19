"use client";

import { formatIRT } from "@/lib/format";
import { useStore } from "@/lib/store";
import { Home, List, LogOut, Pencil, Plus, Tag as TagIcon, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { BalanceModal } from "./BalanceModal";
import { EntryModal } from "./EntryModal";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/transactions", label: "Transactions", icon: List },
  { href: "/tags", label: "Tags", icon: TagIcon },
];

export function AppShell({ children, version }: { children: React.ReactNode; version: string }) {
  const path = usePathname();
  const { balance, loading, error, localMode, signOut, addOpen, closeAdd, openAdd } = useStore();
  const [balanceOpen, setBalanceOpen] = useState(false);
  const isActive = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));
  const onReleaseNotes = path === "/release-notes";
  const versionLink = (
    <Link
      href="/release-notes"
      aria-label={`Version ${version}, release notes`}
      aria-current={onReleaseNotes ? "page" : undefined}
      className="inline-flex min-h-6 items-center rounded-sm text-xs text-muted underline underline-offset-2 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand aria-[current=page]:font-semibold"
    >
      <bdi>v{version}</bdi>
    </Link>
  );

  return (
    <div className="flex min-h-dvh">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1.5 border-r border-line bg-surface px-4 py-6 lg:flex">
        <Logo />
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className={`flex h-10 items-center gap-3 rounded-[10px] px-3 text-sm font-medium transition ${
              isActive(href) ? "bg-brand-soft text-brand" : "text-muted hover:bg-subtle hover:text-ink"
            }`}
          >
            <Icon size={18} /> {label}
          </Link>
        ))}
        <div className="flex-1" />
        <div className="rounded-xl bg-brand-soft p-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium text-muted">Current balance</div>
            <button type="button" onClick={() => setBalanceOpen(true)} disabled={loading || !!error} className="icon-btn size-7" aria-label="Edit balance" title="Edit balance">
              <Pencil size={14} />
            </button>
          </div>
          <div className={`mt-1 text-base font-bold tabular ${balance < 0 ? "text-expense" : "text-brand"}`}>
            {loading ? "…" : formatIRT(balance)}
          </div>
        </div>
        {!localMode && (
          <button onClick={signOut} className="mt-1 flex h-9 items-center gap-3 rounded-[10px] px-3 text-sm text-muted hover:bg-subtle hover:text-ink cursor-pointer">
            <LogOut size={16} /> Sign out
          </button>
        )}
        <div className="px-3">{versionLink}</div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center gap-3 border-b border-line bg-surface/90 px-4 py-3 backdrop-blur lg:hidden">
          <Logo versionLink={versionLink} />
          <div className="flex-1" />
          <button type="button" onClick={() => setBalanceOpen(true)} disabled={loading || !!error} aria-label="Edit balance" className={`flex min-h-9 items-center gap-2 text-sm font-bold tabular cursor-pointer ${balance < 0 ? "text-expense" : "text-brand"}`}>
            {loading ? "…" : formatIRT(balance)} <Pencil size={14} />
          </button>
        </header>
        {localMode && (
          <div className="bg-[#FEF7E0] px-4 py-2 text-center text-xs text-[#713B12]">
            Local mode: data is saved in this browser only. Set the Supabase keys to sync.
          </div>
        )}
        <main className="mx-auto w-full max-w-[1200px] flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-10">
          {error && !onReleaseNotes ? (
            <div className="card p-6 text-sm text-expense">Couldn’t load your data: {error}</div>
          ) : (
            children
          )}
        </main>
        <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t border-line bg-surface pb-[env(safe-area-inset-bottom)] lg:hidden">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${isActive(href) ? "text-brand" : "text-muted"}`}>
              <Icon size={20} /> {label}
            </Link>
          ))}
        </nav>
        <button
          onClick={openAdd}
          aria-label="Add entry"
          className="fixed right-4 bottom-20 z-10 inline-flex size-14 items-center justify-center rounded-full bg-brand text-white shadow-lg lg:hidden cursor-pointer"
        >
          <Plus size={24} />
        </button>
      </div>
      <BalanceModal open={balanceOpen} onClose={() => setBalanceOpen(false)} />
      <EntryModal open={addOpen} onClose={closeAdd} />
    </div>
  );
}

function Logo({ versionLink }: { versionLink?: React.ReactNode }) {
  return (
    <div className={`flex items-center gap-2.5 ${versionLink ? "" : "pb-5 ps-2"}`}>
      <div className="flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-brand text-white">
        <Wallet size={18} />
      </div>
      <div>
        <div className="text-[17px] leading-tight font-bold">Hesab</div>
        {versionLink ?? <div className="text-[11px] text-muted">Personal finance · IRT</div>}
      </div>
    </div>
  );
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center gap-3">
      <div className="min-w-0 flex-1">
        <h1 className="text-2xl font-bold sm:text-[26px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted">{subtitle}</p>}
      </div>
      {children}
    </div>
  );
}
