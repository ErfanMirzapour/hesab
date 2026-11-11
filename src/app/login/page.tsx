"use client";

import { createClient } from "@/lib/supabase/client";
import { Wallet } from "lucide-react";
import { useState } from "react";

export default function Login() {
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    const sb = createClient();
    const res =
      mode === "in"
        ? await sb.auth.signInWithPassword({ email, password })
        : await sb.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
    setBusy(false);
    if (res.error) return setMsg({ ok: false, text: res.error.message });
    if (mode === "up" && !res.data.session) {
      return setMsg({ ok: true, text: "Check your email to confirm your account, then sign in." });
    }
    window.location.href = "/dashboard";
  }

  return (
    <div className="flex min-h-dvh items-center justify-center p-4">
      <form onSubmit={submit} className="card w-full max-w-[380px] p-7">
        <div className="mb-6 flex items-center gap-2.5">
          <div className="flex size-9 items-center justify-center rounded-[10px] bg-brand text-white"><Wallet size={20} /></div>
          <div>
            <div className="text-lg leading-tight font-bold">Hesab</div>
            <div className="text-xs text-muted">Personal finance · IRT</div>
          </div>
        </div>
        <h1 className="mb-1 text-xl font-bold">{mode === "in" ? "Sign in" : "Create your account"}</h1>
        <p className="mb-5 text-sm text-muted">{mode === "in" ? "Welcome back." : "Your entries are private to you."}</p>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" required autoComplete="email" className="field mb-4" value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="label" htmlFor="password">Password</label>
        <input id="password" type="password" required minLength={6} autoComplete={mode === "in" ? "current-password" : "new-password"} className="field mb-5" value={password} onChange={(e) => setPassword(e.target.value)} />
        {msg && <p className={`mb-4 rounded-lg px-3 py-2 text-sm ${msg.ok ? "bg-brand-soft text-brand" : "bg-expense-soft text-expense"}`}>{msg.text}</p>}
        <button className="btn-primary w-full" disabled={busy}>{mode === "in" ? "Sign in" : "Create account"}</button>
        <p className="mt-4 text-center text-sm text-muted">
          {mode === "in" ? "No account yet? " : "Already have one? "}
          <button type="button" className="font-semibold text-brand hover:underline cursor-pointer" onClick={() => { setMode(mode === "in" ? "up" : "in"); setMsg(null); }}>
            {mode === "in" ? "Create one" : "Sign in"}
          </button>
        </p>
      </form>
    </div>
  );
}
