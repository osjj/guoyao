"use client";

import { useRef, useState, type FormEvent } from "react";
import { Settings2, X } from "lucide-react";
import { incomingProviders, outgoingProviders, type MailChannel } from "@/lib/mailbox/providers";

type Connection = { host: string | null; customHost: string | null; saved: boolean };
type Settings = { imap: Connection; smtp: Connection; account: string };
const endpoint = "/api/admin/mailbox/settings";

export function MailboxSettings() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<Settings | null>(null);
  const [channel, setChannel] = useState<MailChannel>("imap");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [formVersion, setFormVersion] = useState(0);
  const [removing, setRemoving] = useState(false);

  async function load() {
    const res = await fetch(endpoint, { cache: "no-store" });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    setState(data);
  }

  async function open() {
    setNotice(""); setState(null); setRemoving(false); setFormVersion(n => n + 1);
    dialog.current?.showModal();
    try { await load(); } catch { setNotice("Could not load mailbox settings. Check your sign-in and database setup."); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true); setNotice("");
    try {
      const res = await fetch(endpoint, {
        method: removing ? "DELETE" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(removing ? { channel } : { channel, ...data }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Connection could not be saved.");
      form.reset(); setRemoving(false);
      setNotice(removing ? "Saved login removed." : "Connection verified and saved.");
      window.dispatchEvent(new Event("mailbox-settings-changed"));
      await load();
    } catch (error) { setNotice(error instanceof Error ? error.message : "Connection settings are unavailable."); }
    finally { setBusy(false); }
  }

  const providers = channel === "imap" ? incomingProviders : outgoingProviders;
  const control = "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-normal text-slate-900";
  return <>
    <button type="button" onClick={open} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"><Settings2 size={16} /> Connections</button>
    <dialog ref={dialog} aria-labelledby="mailbox-settings-title" onCancel={event => { if (busy) event.preventDefault(); }}
      onClose={() => setFormVersion(n => n + 1)}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(28rem,calc(100vw-2rem))] overflow-auto rounded-2xl bg-white p-6 text-slate-900 shadow-2xl backdrop:bg-black/40">
      <header className="mb-5 flex items-start justify-between gap-3">
        <div><h2 id="mailbox-settings-title" className="text-xl font-bold">Mailbox connections</h2><p className="mt-1 text-sm text-slate-600">{state?.account}</p></div>
        <button type="button" disabled={busy} aria-label="Close connections" onClick={() => dialog.current?.close()} className="rounded-md p-1.5 hover:bg-slate-100"><X size={20} /></button>
      </header>
      <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1" aria-label="Connection type">
        {(["imap", "smtp"] as const).map(key => <button type="button" key={key} disabled={busy} aria-pressed={channel === key}
          onClick={() => { setChannel(key); setNotice(""); setRemoving(false); }}
          className={`rounded-lg px-3 py-2 text-sm font-semibold ${channel === key ? "bg-white shadow-sm" : "text-slate-600"}`}>
          {key === "imap" ? "Incoming (IMAP)" : "Outgoing (SMTP)"}</button>)}
      </div>
      {state && <form key={channel + formVersion} onSubmit={submit} className="mt-4 space-y-4">
        <p className="break-words text-sm text-slate-600">{state[channel].host ? "Configured server · " + state[channel].host : "No connection configured."}</p>
        {removing ? <p className="text-sm">Remove the saved login for this connection? A matching server environment configuration will take over if available.</p> : <>
          <p className="text-sm leading-relaxed">{channel === "imap" ? "For forwarded mail, connect the destination inbox that receives Guoyao messages." : "Connect a service authorized to send from " + state.account + "."}</p>
          <label className="block text-sm font-semibold">Provider<select name="provider" className={control} disabled={busy}>{Object.entries(providers).map(([key, item]) => <option key={key} value={key}>{item.label}</option>)}{state[channel].customHost && <option value="server">Custom · {state[channel].customHost}</option>}</select></label>
          <label className="block text-sm font-semibold">Provider login<input name="user" autoComplete="off" required maxLength={320} disabled={busy} className={control} /></label>
          <label className="block text-sm font-semibold">App password or SMTP credential<input type="password" name="pass" autoComplete="new-password" required maxLength={2048} disabled={busy} className={control} /></label>
          {channel === "imap" && <p className="text-xs leading-5 text-slate-600">For QQ Mail, enable IMAP in QQ settings and enter its client authorization code here.</p>}
          <details className="text-xs leading-5 text-slate-600"><summary className="cursor-pointer font-semibold">Use a different provider</summary>
            <p className="mt-2">{channel === "imap" ? "Set IMAP_HOST, IMAP_PORT, IMAP_USER and IMAP_PASS on the server." : "Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and SMTP_FROM on the server. SMTP_FROM must match the Guoyao address."}</p>
          </details>
        </>}
        <div className="flex flex-wrap items-center gap-3">
          <button disabled={busy} className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">{busy ? "Working…" : removing ? "Confirm removal" : "Verify and save"}</button>
          {state[channel].saved && <button type="button" disabled={busy} className="text-sm font-semibold text-slate-600 underline" onClick={() => { setRemoving(!removing); setNotice(""); }}>{removing ? "Cancel" : "Remove saved login"}</button>}
        </div>
      </form>}
      <p role="status" className="mt-4 text-sm font-semibold">{notice || (!state ? "Loading connections…" : "")}</p>
    </dialog>
  </>;
}
