"use client";

import { useRef, useState, type FormEvent } from "react";
import { Cable, Mail, MailCheck, Server, X } from "lucide-react";
import { incomingProviders, outgoingProviders, type MailChannel } from "@/lib/mailbox/providers";
import { mailboxRequest, messageFor } from "./mailbox/client";
import styles from "./mailbox/mailbox.module.css";

type Connection = { host: string | null; customHost: string | null; saved: boolean };
type Settings = { imap: Connection; smtp: Connection; account: string; senderAddress: string | null };
const providerLabels: Record<string, string> = { qq: "QQ 邮箱", exmail: "腾讯企业邮箱", netease: "网易 163 邮箱" };

export function MailboxSettings() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<Settings | null>(null);
  const [channel, setChannel] = useState<MailChannel>("imap");
  const [pickedProvider, setPickedProvider] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [formVersion, setFormVersion] = useState(0);
  const [removing, setRemoving] = useState(false);

  async function load() {
    setState(await mailboxRequest<Settings>("/settings"));
  }

  async function open() {
    setNotice(""); setState(null); setPickedProvider(null); setRemoving(false); setFormVersion(n => n + 1);
    dialog.current?.showModal();
    try { await load(); } catch (error) { setNotice(messageFor(error)); }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true); setNotice("");
    try {
      await mailboxRequest("/settings", {
        method: removing ? "DELETE" : "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(removing ? { channel } : { channel, ...data }),
      });
      form.reset(); setRemoving(false); setPickedProvider(null);
      setNotice(removing ? "已移除保存的登录信息。" : "邮箱连接已验证并保存。");
      window.dispatchEvent(new Event("mailbox-settings-changed"));
      await load();
    } catch (error) { setNotice(messageFor(error)); }
    finally { setBusy(false); }
  }

  const providers = channel === "imap" ? incomingProviders : outgoingProviders;
  const configuredHost = state?.[channel].host;
  const configuredProvider = Object.entries(providers).find(([, item]) => item.host === configuredHost)?.[0];
  const selectedProvider = pickedProvider ?? configuredProvider ?? (configuredHost && state?.[channel].customHost === configuredHost ? "server" : "qq");
  const qqSender = channel === "smtp" && selectedProvider === "qq";
  const control = "mt-1.5 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base font-normal text-slate-900 sm:text-sm";
  return <>
    <button type="button" onClick={open} className={styles.headerButton} title="邮箱连接">
      <Cable size={16} aria-hidden="true" /> 邮箱连接
    </button>
    <dialog ref={dialog} aria-labelledby="mailbox-settings-title" onCancel={event => { if (busy) event.preventDefault(); }}
      onClose={() => setFormVersion(n => n + 1)}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(28rem,calc(100vw-1rem))] overflow-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-4 text-slate-900 shadow-2xl backdrop:bg-[#111d32a3] sm:p-6">
      <header className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="mailbox-settings-title" className="flex items-center gap-2 text-lg font-semibold leading-tight text-[#122c49]">
            <Cable size={17} className="shrink-0 text-[#245cca]" aria-hidden="true" /> 邮箱连接
          </h2>
          <p className="mt-1.5 text-sm text-slate-600">分别设置收信和发信连接。</p>
        </div>
        <button type="button" disabled={busy} aria-label="关闭邮箱连接" title="关闭邮箱连接"
          onClick={() => dialog.current?.close()} className="grid size-8 shrink-0 place-items-center rounded-md text-slate-500 hover:bg-blue-50 hover:text-[#245cca]"><X size={18} aria-hidden="true" /></button>
      </header>
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1" role="group" aria-label="连接类型">
        {(["imap", "smtp"] as const).map(key => <button type="button" key={key} disabled={busy} aria-pressed={channel === key}
          onClick={() => { setChannel(key); setPickedProvider(null); setNotice(""); setRemoving(false); }}
          className="rounded-md px-2 py-2 text-sm font-medium text-slate-600 hover:text-[#245cca] aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-[#245cca] aria-pressed:shadow-sm">
          {key === "imap" ? "收信（IMAP）" : "发信（SMTP）"}</button>)}
      </div>
      {state && <form key={channel + formVersion} onSubmit={submit} className="mt-4 space-y-4">
        <dl className="divide-y divide-slate-200 rounded-lg border border-slate-200 bg-slate-50 px-3.5 text-sm [overflow-wrap:anywhere]">
          <div className="py-2.5">
            <dt className="flex items-center gap-2 font-medium text-[#122c49]">
              <Server size={15} className="text-[#245cca]" aria-hidden="true" /> {channel === "imap" ? "收信服务器" : "发信服务器"}
            </dt>
            <dd className="mt-1 text-slate-600">{state[channel].host || "尚未配置"}</dd>
          </div>
          <div className="py-2.5">
            <dt className="flex items-center gap-2 font-medium text-[#122c49]">
              {channel === "smtp" ? <><MailCheck size={15} className="text-[#245cca]" aria-hidden="true" /> 当前发件人</>
                : <><Mail size={15} className="text-[#245cca]" aria-hidden="true" /> 企业邮箱</>}
            </dt>
            <dd className="mt-1 text-slate-600">{channel === "smtp" ? state.senderAddress || "尚未配置" : state.account}</dd>
          </div>
        </dl>
        {removing ? <p className="text-sm">确定移除此连接保存的登录信息吗？移除后，若服务器已有此连接的配置，将使用服务器配置。</p> : <>
          <p className="text-sm leading-relaxed">{channel === "imap"
            ? `连接用于接收 ${state.account} 邮件的收件箱。同步会导入国耀往来邮件，包括可关联到现有会话的客户回复。`
            : qqSender ? "验证并保存后，将通过此 QQ 邮箱发信。客户回复会发到此 QQ 邮箱，配置「收信」后即可同步。"
            : `连接已获授权从 ${state.account} 发信的服务商。`}</p>
          <label className="block text-sm font-semibold">邮件服务商<select name="provider" value={selectedProvider} onChange={(event) => setPickedProvider(event.target.value)} className={control} disabled={busy}>{Object.entries(providers).map(([key, item]) => <option key={key} value={key}>{providerLabels[key] ?? item.label}</option>)}{state[channel].customHost && <option value="server">自定义 · {state[channel].customHost}</option>}</select></label>
          <label className="block text-sm font-semibold">{qqSender ? "QQ 发件邮箱" : "登录账号"}<input key={selectedProvider + "/login"} name="user" type={qqSender ? "email" : "text"} placeholder={qqSender ? "name@qq.com" : undefined} autoComplete="off" required maxLength={320} disabled={busy} className={control} /></label>
          <label className="block text-sm font-semibold">{selectedProvider === "qq" ? "QQ 邮箱授权码" : "应用专用密码或 SMTP 凭据"}<input key={selectedProvider + "/password"} type="password" name="pass" autoComplete="new-password" required maxLength={2048} disabled={busy} className={control} /></label>
          {channel === "imap" && selectedProvider === "qq" && <p className="text-xs leading-5 text-slate-600">请先在 QQ 邮箱开启 IMAP，再填写生成的客户端授权码。</p>}
          <details className="text-xs leading-5 text-slate-600"><summary className="cursor-pointer font-semibold">使用其他服务商</summary>
            <p className="mt-2">{channel === "imap" ? "在服务器设置 IMAP_HOST、IMAP_PORT、IMAP_USER 和 IMAP_PASS。" : "在服务器设置 SMTP_HOST、SMTP_PORT、SMTP_USER、SMTP_PASS 和 SMTP_FROM。SMTP_FROM 须与国耀发件地址一致。"}</p>
          </details>
        </>}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 pt-3.5">
          {state[channel].saved && <button type="button" disabled={busy} className="rounded-md px-2 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-[#122c49]" onClick={() => { setRemoving(!removing); setNotice(""); }}>{removing ? "取消" : "移除保存的登录信息"}</button>}
          <button type="submit" disabled={busy} className={`rounded-lg px-4 py-2.5 text-sm font-semibold text-white ${removing ? "bg-red-700 hover:enabled:bg-red-800" : "bg-[#245cca] hover:enabled:bg-[#1d4eae]"}`}>{busy ? "处理中…" : removing ? "确认移除" : "验证并保存"}</button>
        </div>
      </form>}
      <p role="status" className={notice || !state ? "mt-3 rounded-lg border border-blue-100 bg-blue-50 px-3 py-2 text-sm text-[#122c49]" : undefined}>
        {notice || (!state ? "正在加载邮箱连接…" : "")}
      </p>
    </dialog>
  </>;
}
