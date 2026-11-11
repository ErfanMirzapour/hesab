import Link from "next/link";
import { ArrowRight, BarChart3, CalendarDays, Tags, Wallet } from "lucide-react";

const features = [
  { icon: Wallet, title: "Keep every transaction in view", description: "Record income and expenses in toman and find the details you need with search and filters." },
  { icon: Tags, title: "Organize your way", description: "Add tags to your transactions to understand where your money comes from and where it goes." },
  { icon: BarChart3, title: "See the bigger picture", description: "Follow your balance, monthly savings, and spending patterns with clear charts." },
  { icon: CalendarDays, title: "Made for the Jalali calendar", description: "Use familiar Jalali dates to review your finances month by month." },
];

export default function Home() {
  return (
    <main className="min-h-dvh bg-[#f7faf9]">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 sm:px-8">
        <Link href="/" className="flex items-center gap-2.5 font-bold text-ink"><span className="flex size-9 items-center justify-center rounded-xl bg-brand text-white"><Wallet size={19} /></span> Hesab</Link>
        <Link href="/login" className="btn-secondary">Sign in</Link>
      </header>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pt-14 pb-20 sm:px-8 lg:grid-cols-2 lg:pt-24 lg:pb-28">
        <div>
          <p className="mb-5 text-sm font-bold tracking-wide text-brand">PERSONAL FINANCE · TOMAN · JALALI</p>
          <h1 className="max-w-xl text-4xl leading-tight font-bold tracking-tight sm:text-5xl lg:text-6xl">A clearer picture of your money.</h1>
          <p className="mt-6 max-w-lg text-lg leading-8 text-muted">Hesab helps you track income and expenses in toman, organize transactions, and see how your finances change over time.</p>
          <Link href="/login" className="btn-primary mt-8 h-12 px-6">Get started <ArrowRight size={17} /></Link>
        </div>
        <div aria-hidden="true" className="rounded-3xl border border-[#d7e9e3] bg-white p-6 shadow-[0_24px_70px_-35px_rgba(15,118,110,0.35)] sm:p-8">
          <div className="flex items-center justify-between border-b border-line pb-5"><span className="font-bold">Your overview</span><span className="rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand">At a glance</span></div>
          <div className="grid grid-cols-2 gap-3 pt-6"><div className="rounded-2xl bg-brand-soft p-5"><div className="text-sm text-muted">Income</div><div className="mt-4 text-xl font-bold text-brand">In one place</div></div><div className="rounded-2xl bg-[#f9f4ee] p-5"><div className="text-sm text-muted">Expenses</div><div className="mt-4 text-xl font-bold">Easy to follow</div></div></div>
          <div className="mt-5 rounded-2xl border border-line p-5"><div className="text-sm font-semibold">Understand your spending</div><div className="mt-6 flex h-28 items-end gap-3">{[42, 68, 52, 85, 65, 100].map((height, i) => <div key={i} className="flex-1 rounded-t-lg bg-brand/20" style={{ height: `${height}%` }} />)}</div></div>
        </div>
      </section>
      <section className="bg-white py-20"><div className="mx-auto max-w-6xl px-5 sm:px-8"><h2 className="text-3xl font-bold tracking-tight">The essentials, all together.</h2><p className="mt-3 max-w-xl leading-7 text-muted">A simple way to keep track of your money and make sense of your day-to-day finances.</p><div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">{features.map(({ icon: Icon, title, description }) => <article key={title}><span className="flex size-11 items-center justify-center rounded-xl bg-brand-soft text-brand"><Icon size={21} /></span><h3 className="mt-5 font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{description}</p></article>)}</div></div></section>
      <footer className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-8 text-sm text-muted sm:px-8"><span>Hesab · Personal finance in toman</span><Link href="/login" className="font-semibold text-brand hover:underline">Sign in</Link></footer>
    </main>
  );
}
