// Hesab: bank SMS import endpoint.
// POST { "text": "<full SMS>" } with header  x-hesab-token: <token from create_import_token()>
// Deployed with verify_jwt=false; it authenticates with its own per-user token instead.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { normalize, parseBluSms } from "./parse.ts";

const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false },
});

async function sha256(s: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });

Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === "GET" && !url.searchParams.get("text")) return json({ ok: true, hint: "POST {text} or GET ?text=" });
  if (req.method !== "POST" && req.method !== "GET") return json({ error: "POST only" }, 405);

  const token = req.headers.get("x-hesab-token") ?? url.searchParams.get("token") ?? "";
  if (token.length < 20) return json({ error: "unauthorized" }, 401);
  const { data: tok } = await supabase.from("import_tokens").select("id,user_id").eq("token_hash", await sha256(token)).maybeSingle();
  if (!tok) return json({ error: "unauthorized" }, 401);
  await supabase.from("import_tokens").update({ last_used_at: new Date().toISOString() }).eq("id", tok.id);

  let text = "";
  const ct = req.headers.get("content-type") ?? "";
  if (req.method === "GET") {
    text = url.searchParams.get("text") ?? "";
  } else if (ct.includes("json")) {
    try { text = String((await req.json()).text ?? ""); } catch { return json({ error: "bad json" }, 400); }
  } else {
    text = await req.text();
  }
  text = text.trim();
  if (!text) return json({ error: "empty text" }, 400);
  if (text.length > 2000) return json({ error: "text too long" }, 413);

  const textHash = await sha256(normalize(text));
  const { data: inbox, error: inboxErr } = await supabase
    .from("sms_inbox")
    .insert({ user_id: tok.user_id, raw_text: text, text_hash: textHash, status: "pending" })
    .select("id")
    .single();
  if (inboxErr) {
    if (inboxErr.code === "23505") return json({ status: "duplicate" });
    console.error(inboxErr);
    return json({ error: "could not save message" }, 500);
  }

  const parsed = parseBluSms(text);
  if (!parsed.ok) {
    await supabase.from("sms_inbox").update({ status: "failed", error: parsed.error }).eq("id", inbox.id);
    return json({ status: "needs_review", reason: parsed.error });
  }
  const p = parsed.data;

  const { data: entry, error: entryErr } = await supabase
    .from("entries")
    .insert({
      user_id: tok.user_id,
      kind: p.kind,
      amount: p.amountToman,
      occurred_on: p.occurredOn,
      // The app shows occurred_time (Tehran local "HH:MM"); occurred_at keeps the exact UTC instant.
      occurred_time: p.occurredTime,
      occurred_at: p.occurredAt,
      balance: p.balanceToman,
      source: "sms",
      title: `بلو · ${p.title}`.slice(0, 120),
      note: `پیامک بانک، ${p.jalaliDate}`,
    })
    .select("id")
    .single();
  if (entryErr) {
    console.error(entryErr);
    await supabase.from("sms_inbox").update({ status: "failed", error: "insert failed: " + entryErr.message, parsed: p }).eq("id", inbox.id);
    return json({ status: "needs_review", reason: "insert failed" });
  }
  // Tag every imported entry with "بلو" so bank imports are easy to filter.
  const findTag = () => supabase.from("tags").select("id").eq("user_id", tok.user_id).eq("name", "بلو").maybeSingle();
  let { data: tag } = await findTag();
  if (!tag) {
    const created = await supabase.from("tags").insert({ user_id: tok.user_id, name: "بلو", color: "#2E90FA" }).select("id").single();
    tag = created.data;
    // A concurrent import may have created it first (unique user_id + name): fetch that one.
    if (!tag && created.error?.code === "23505") ({ data: tag } = await findTag());
  }
  if (tag) {
    const { error: tagErr } = await supabase.from("entry_tags").insert({ entry_id: entry.id, tag_id: tag.id });
    if (tagErr) console.error("could not tag entry", tagErr);
  } else {
    console.error("could not find or create the بلو tag");
  }

  await supabase.from("sms_inbox").update({ status: "imported", parsed: p, entry_id: entry.id }).eq("id", inbox.id);
  return json({ status: "imported", kind: p.kind, amount_toman: p.amountToman, date: p.occurredOn, time: p.occurredTime });
});
