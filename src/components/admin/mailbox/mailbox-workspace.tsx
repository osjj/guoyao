"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  AtSign, ChevronLeft, ChevronRight, Inbox, LoaderCircle, Mail, MailOpen,
  MessagesSquare, Paperclip, RefreshCw, Search, Send, SquarePen, X,
} from "lucide-react";
import type { MailboxList, MailboxRow } from "@/lib/mailbox/types";
import { mailDate, mailboxRequest, messageFor } from "./client";
import { ComposeDialog, type ComposeSeed, type DraftCache, type SendResult } from "./compose";
import { Conversation } from "./conversation";
import styles from "./mailbox.module.css";

const folders = [
  { id: "inbox", label: "Inbox", icon: Inbox },
  { id: "unread", label: "Unread", icon: Mail },
  { id: "sent", label: "Sent", icon: Send },
] as const;

type Folder = typeof folders[number]["id"];
type Selection = { threadKey: string; unread: boolean };
type Notice = { text: string; error?: boolean };
type ListState = { query: string; version: number; data?: MailboxList; error?: string };
type SyncResult = { imported: number; hasMore: boolean; warning?: string };
const autoSyncPeriod = 120_000;

export function MailboxWorkspace({
  adminId, initialCompose, settings,
}: { adminId: string; initialCompose?: ComposeSeed; settings: ReactNode }) {
  const [filters, setFilters] = useState<{ folder: Folder; page: number; q: string }>({ folder: "inbox", page: 1, q: "" });
  const [search, setSearch] = useState("");
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<ListState | null>(null);
  const [selection, setSelection] = useState<Selection | null>(null);
  const [readerVersion, setReaderVersion] = useState(0);
  const [compose, setCompose] = useState<ComposeSeed | null>(initialCompose ?? null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [moreSync, setMoreSync] = useState(false);
  const [autoError, setAutoError] = useState("");
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [marking, setMarking] = useState<Set<string>>(() => new Set());
  const [draftCache] = useState<DraftCache>(() => new Map());
  const syncGuard = useRef(false);
  const lastAttempt = useRef(0);
  const readRequests = useRef(new Set<string>());
  const searchRef = useRef<HTMLInputElement>(null);
  const selectedButton = useRef<HTMLButtonElement | null>(null);
  const query = new URLSearchParams({ ...filters, page: String(filters.page) }).toString();

  useEffect(() => {
    const abort = new AbortController();
    mailboxRequest<MailboxList>(`?${query}`, { signal: abort.signal })
      .then((data) => { if (!abort.signal.aborted) setState({ query, version, data }); })
      .catch((cause) => {
        if (!abort.signal.aborted) setState((previous) => ({
          query, version, error: messageFor(cause), data: previous?.query === query ? previous.data : undefined,
        }));
      });
    return () => abort.abort();
  }, [query, version]);

  useEffect(() => {
    const settingsChanged = () => {
      setVersion((v) => v + 1);
      setMoreSync(false);
      setAutoError("");
      setLastChecked(null);
      lastAttempt.current = 0;
      setSelection(null);
      setNotice(null);
    };
    window.addEventListener("mailbox-settings-changed", settingsChanged);
    return () => window.removeEventListener("mailbox-settings-changed", settingsChanged);
  }, []);

  const list = state?.query === query ? state.data : undefined;
  const error = state?.query === query && state.version === version ? state.error : undefined;
  const loading = state?.query !== query || state.version !== version;
  const config = state?.data;

  function searchFor(value: string) {
    setFilters((previous) => ({ ...previous, page: 1, q: value.trim() }));
    setSelection(null);
  }

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    searchFor(search);
  }

  async function mark(key: string, isRead: boolean) {
    if (readRequests.current.has(key)) return;
    readRequests.current.add(key);
    setMarking(new Set(readRequests.current));
    try {
      await mailboxRequest("/read", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ threadKey: key, isRead }),
      });
      setSelection((current) => current?.threadKey === key ? { ...current, unread: !isRead } : current);
      setVersion((v) => v + 1);
    } catch (cause) { setNotice({ text: messageFor(cause), error: true }); }
    finally {
      readRequests.current.delete(key);
      setMarking(new Set(readRequests.current));
    }
  }

  function open(row: MailboxRow, button: HTMLButtonElement) {
    selectedButton.current = button;
    setSelection({ threadKey: row.threadKey, unread: row.unread });
    if (row.unread) void mark(row.threadKey, true);
  }

  function back() {
    setSelection(null);
    requestAnimationFrame(() => {
      const target = selectedButton.current?.isConnected ? selectedButton.current : searchRef.current;
      target?.focus();
    });
  }

  const sync = useCallback(async (automatic = false) => {
    if (syncGuard.current) return;
    syncGuard.current = true;
    lastAttempt.current = Date.now();
    setSyncing(true);
    if (!automatic) setNotice(null);
    let imported = 0;
    let result: SyncResult | undefined;
    try {
      for (let batch = 0; batch < (automatic ? 1 : 3); batch++) {
        result = await mailboxRequest<SyncResult>("/sync", { method: "POST" });
        imported += result.imported;
        setMoreSync(result.hasMore);
        if (!result.hasMore || result.warning) break;
      }
      setAutoError("");
      setLastChecked(new Date().toISOString());
      const outcome = imported ? `Imported ${imported} new message${imported === 1 ? "" : "s"}.` : "No new messages in this batch.";
      if (!automatic) {
        setNotice({ text: [outcome, result?.warning, result?.hasMore && "Continue syncing to import the next batch."].filter(Boolean).join(" "), error: Boolean(result?.warning) });
      } else if (result?.warning) {
        const text = result.warning;
        setNotice((current) => current ?? { text, error: true });
      }
    } catch (cause) {
      const text = [imported > 0 && `Imported ${imported} before the connection stopped.`, messageFor(cause)].filter(Boolean).join(" ");
      setAutoError(text);
    } finally {
      syncGuard.current = false;
      setSyncing(false);
      if (!automatic || result) setVersion((v) => v + 1);
      if (!automatic) setReaderVersion((v) => v + 1);
    }
  }, []);

  const canSync = config?.canSync;
  const syncedAt = config?.lastSync;
  useEffect(() => {
    if (!canSync || autoError) return;
    const check = () => {
      if (document.visibilityState !== "visible" || !navigator.onLine) return;
      const recent = Math.max(lastAttempt.current, Date.parse(syncedAt || "") || 0);
      if (Date.now() - recent >= autoSyncPeriod) void sync(true);
    };
    const initialCheck = window.setTimeout(check, 0);
    const timer = window.setInterval(check, autoSyncPeriod);
    document.addEventListener("visibilitychange", check);
    window.addEventListener("online", check);
    return () => {
      window.clearTimeout(initialCheck);
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("online", check);
    };
  }, [canSync, syncedAt, autoError, sync]);

  function afterSend(result: SendResult) {
    setCompose(null);
    setSearch("");
    setFilters({ folder: "sent", page: 1, q: "" });
    setSelection({ threadKey: result.threadKey, unread: false });
    setVersion((v) => v + 1);
    setReaderVersion((v) => v + 1);
    if (result.status === "SENDING" || result.status === "UNKNOWN") {
      setNotice({ text: result.status === "SENDING" ? "The send request is in progress. Check its status in Sent." : "Delivery is unconfirmed. Check the sending mailbox before sending again.", error: true });
    } else if (result.rejectedAddresses?.length) {
      setNotice({ text: `Message partially accepted. Rejected recipients: ${result.rejectedAddresses.join(", ")}.`, error: true });
    } else {
      setNotice({ text: "Message accepted by the sending mail server." });
    }
  }

  const draftKey = compose && config ? [
    "guoyao-mail-draft-v1", adminId, config.account,
    compose.replyToId || compose.inquiryId || `new:${compose.to}:${compose.subject}`, compose.cc ? "reply-all" : "direct",
  ].map(encodeURIComponent).join(":") : "";
  const lastSync = lastChecked || config?.lastSync;
  return (
    <div className={styles.workspace}>
      <header className={styles.header}>
        <div><h1>Mailbox</h1>
          <p className={styles.identity}><AtSign size={15} aria-hidden="true" />{config?.account || "Sales correspondence"}
            {canSync && !autoError && <span className={styles.autoStatus}>Checks every 2 min while open</span>}
          </p>
        </div>
        <div className={styles.headerActions}>
          {settings}
          <button className={styles.button} disabled={syncing || !config?.canSync} onClick={() => void sync()}>
            <RefreshCw size={15} className={syncing ? styles.spin : undefined} />
            {syncing ? "Syncing…" : moreSync ? "Continue sync" : "Sync mail"}
          </button>
          <button className={styles.primary} disabled={!config} onClick={() => setCompose({ to: "", subject: "" })}>
            <SquarePen size={16} /> Compose
          </button>
        </div>
      </header>
      {config && (!config.canSync || !config.canSend) && <details className={styles.setup}>
        <summary>{!config.canSync && !config.canSend ? "Connect your mailbox to receive and send email" : !config.canSync ? "Connect incoming mail to sync messages" : "Connect outgoing mail to send messages"}</summary>
        <p>Open Connections and enter your email provider’s {!config.canSync && !config.canSend ? "IMAP and SMTP" : !config.canSync ? "IMAP" : "SMTP"} login details.</p>
      </details>}
      {notice && <p className={notice.error ? styles.alert : styles.notice} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
      {autoError && <p className={styles.alert} role="alert">{autoError} Automatic checks are paused. Use Sync mail to resume.</p>}
      {error && <div className={styles.alert} role="alert">{error}{" "}
        <button className={styles.quiet} onClick={() => setVersion((v) => v + 1)}>Try again</button>
      </div>}
      <div className={styles.surface}>
        <nav className={styles.folderBar} aria-label="Mailbox folders">
          {folders.map(({ id, label, icon: Icon }) => <button key={id} type="button" aria-pressed={filters.folder === id}
            onClick={() => { setFilters({ ...filters, folder: id, page: 1 }); setSelection(null); }}>
            <Icon size={15} aria-hidden="true" /> {label}
            {id === "unread" && !!config?.unread && <span className={styles.count}>{config.unread}</span>}
          </button>)}
          {lastSync && <span className={styles.syncTime} title={mailDate(lastSync, true)}>Last checked {mailDate(lastSync)}</span>}
          <button type="button" className={styles.refresh} aria-label="Refresh mailbox list" title="Refresh list"
            disabled={loading} onClick={() => { setVersion((v) => v + 1); setReaderVersion((v) => v + 1); }}>
            <RefreshCw size={14} aria-hidden="true" />
          </button>
        </nav>
        <div className={styles.split} data-reading={Boolean(selection)}>
          <section className={styles.list} aria-label="Conversations">
            <div className={styles.listTools}><form className={styles.search} role="search" onSubmit={submitSearch}>
              <input ref={searchRef} aria-label="Search mailbox folder" placeholder="Search this folder…" type="search"
                value={search} maxLength={200} onChange={(event) => setSearch(event.target.value)} />
              {(search || filters.q) && <button type="button" className={styles.icon} aria-label="Clear search"
                onClick={() => { setSearch(""); searchFor(""); searchRef.current?.focus(); }}><X size={14} /></button>}
              <button className={styles.icon} aria-label="Search conversations" type="submit"><Search size={16} /></button>
            </form></div>
            <div className={styles.conversationList} aria-busy={loading}>
              {list?.items.map((item) => <button type="button" key={item.threadKey} className={styles.item}
                data-unread={item.unread} aria-current={selection?.threadKey === item.threadKey} onClick={(event) => open(item, event.currentTarget)}>
                {item.unread && <span className={styles.unreadDot} aria-label="Unread" role="img" />}
                <span className={styles.itemTop}><span className={styles.itemPerson}>{item.contact || "Unknown contact"}</span>
                  <time dateTime={item.occurredAt}>{mailDate(item.occurredAt)}</time></span>
                <span className={styles.itemSubject}>{item.subject || "(No subject)"}</span>
                <span className={styles.itemMeta}>
                  {item.hasAttachments && <Paperclip size={12} aria-label="Has attachments" />}
                  {item.count > 1 && <span className={styles.count} title={`${item.count} messages`}>{item.count}</span>}
                  <span className={styles.itemSnippet}>{item.preview || "Open message"}</span>
                </span>
                {(item.status === "UNKNOWN" || item.status === "SENDING" || item.status === "FAILED") &&
                  <span className={styles.delivery}>{item.status === "UNKNOWN" ? "Delivery unconfirmed" : item.status === "SENDING" ? "Sending" : "Send failed"}</span>}
              </button>)}
            </div>
            {!list && loading && <div className={styles.empty} role="status"><LoaderCircle size={22} className={styles.spin} /> Loading messages…</div>}
            {list && !list.items.length && <div className={styles.empty}>
              {filters.folder === "unread" ? <MailOpen size={29} /> : <Inbox size={29} />}
              <strong>{filters.q ? "No matching conversations" : filters.folder === "unread" ? "No unread messages" : filters.folder === "sent" ? "No sent messages" : "Your inbox is empty"}</strong>
              {filters.q ? <button type="button" className={styles.quiet} onClick={() => { setSearch(""); searchFor(""); }}>Clear search</button>
                : <p>{filters.folder === "sent" ? "Messages you send will appear here." : filters.folder === "unread" ? "New incoming conversations will appear here." :
                  config?.canSync ? "Sync mail to check for incoming messages." : "Open Connections to set up incoming mail."}</p>}
            </div>}
            {list && <nav className={styles.pagination} aria-label="Conversation pages">
              <span>{list.total} conversation{list.total === 1 ? "" : "s"}{list.pages > 1 && ` · ${list.page} of ${list.pages}`}</span>
              <div className={styles.row}>
                <button type="button" className={styles.icon} aria-label="Previous page" disabled={list.page <= 1}
                  onClick={() => { setFilters({ ...filters, page: list.page - 1 }); setSelection(null); }}><ChevronLeft size={17} /></button>
                <button type="button" className={styles.icon} aria-label="Next page" disabled={list.page >= list.pages}
                  onClick={() => { setFilters({ ...filters, page: list.page + 1 }); setSelection(null); }}><ChevronRight size={17} /></button>
              </div>
            </nav>}
          </section>
          {selection ? <Conversation key={`${selection.threadKey}:${readerVersion}`} threadKey={selection.threadKey} ownAddresses={[config?.account || "", config?.senderAddress || ""]} unread={selection.unread}
            marking={marking.has(selection.threadKey)} onMark={() => void mark(selection.threadKey, selection.unread)}
            onBack={back} onReply={setCompose} />
            : <section className={styles.reader} aria-label="Conversation reader">
              <div className={styles.empty}><MessagesSquare size={34} strokeWidth={1.4} /><strong>Select a conversation</strong>
                <p>Read its messages, download files or reply.</p></div>
            </section>}
        </div>
      </div>
      {compose && config && <ComposeDialog key={draftKey} seed={compose} storageKey={draftKey} cache={draftCache}
        canSend={config.canSend} senderAddress={config.senderAddress} onClose={() => setCompose(null)} onResult={afterSend} />}
    </div>
  );
}
