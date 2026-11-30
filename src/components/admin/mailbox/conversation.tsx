"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowLeft, ChevronDown, Download, Inbox, LoaderCircle, Mail, MailOpen, Reply, ReplyAll } from "lucide-react";
import type { MailboxItem } from "@/lib/mailbox/types";
import { fileSize, mailDate, mailboxRequest, messageFor } from "./client";
import type { ComposeSeed } from "./compose";
import styles from "./mailbox.module.css";

type Thread = { messages: MailboxItem[]; nextBefore: string | null };

function replySeed(message: MailboxItem): ComposeSeed {
  const to = message.direction === "INBOUND" ? message.replyTo || message.fromAddress : message.toAddresses.join(", ");
  const subject = /^re:/i.test(message.subject) ? message.subject : `Re: ${message.subject}`;
  return { to, subject: subject.slice(0, 300), replyToId: message.id };
}

function messageText(body: string) {
  const nodes: ReactNode[] = [];
  let end = 0;
  for (const match of body.matchAll(/https?:\/\/[^\s<>"']+/gi)) {
    const at = match.index!;
    const candidate = match[0].replace(/[.,!?]+$/, "");
    if (!URL.canParse(candidate)) continue;
    nodes.push(body.slice(end, at), <a key={at} href={candidate} target="_blank" rel="noopener noreferrer">{candidate}</a>);
    end = at + candidate.length;
  }
  nodes.push(body.slice(end));
  return nodes;
}

function Message({ item, account, onReply }: { item: MailboxItem; account: string; onReply: (seed: ComposeSeed) => void }) {
  const seed = replySeed(item);
  const excluded = new Set([account, item.fromAddress, ...seed.to.split(",")].map((address) => address.trim().toLowerCase()));
  const cc = [...item.toAddresses, ...item.ccAddresses].filter((address) => {
    const key = address.toLowerCase();
    if (!key || excluded.has(key)) return false;
    excluded.add(key);
    return true;
  }).join(", ");
  return (
    <>
      <div className={styles.messageHeader}>
        <div className={styles.sender}>{item.fromName || item.fromAddress || "Unknown sender"}
          {item.fromName && <small>&lt;{item.fromAddress}&gt;</small>}
        </div>
        <time dateTime={item.occurredAt}>{mailDate(item.occurredAt, true)}</time>
      </div>
      <p className={styles.recipients}>To {item.toAddresses.join(", ") || "undisclosed recipients"}
        {item.ccAddresses.length > 0 && <><br />Cc {item.ccAddresses.join(", ")}</>}
        {item.replyTo && item.replyTo !== item.fromAddress && <><br />Reply to {item.replyTo}</>}
      </p>
      {item.status === "UNKNOWN" && <p className={styles.delivery}>Delivery unconfirmed. Check the sending mailbox before sending again.</p>}
      {item.status === "SENDING" && <p className={styles.delivery}>Send in progress</p>}
      {item.status === "FAILED" && <p className={styles.delivery}>Send failed</p>}
      {item.rejectedAddresses?.length > 0 && <p className={styles.delivery}>Rejected recipients: {item.rejectedAddresses.join(", ")}</p>}
      <div className={styles.body}>{item.body ? messageText(item.body) : item.attachments.length ? "See attached files." : "No message text."}</div>
      {item.attachments.length > 0 && <div className={styles.attachments}>
        {item.attachments.map((file) => <a key={file.id} className={styles.attachment}
          href={`/api/admin/mailbox/attachments/${encodeURIComponent(file.id)}`} download>
          <Download size={14} /><span>{file.filename} · {fileSize(file.size)}</span>
        </a>)}
      </div>}
      {seed.to && (item.status === "RECEIVED" || item.status === "SENT") && <div className={styles.replyActions}>
        <button type="button" className={styles.quiet} onClick={() => onReply(seed)}><Reply size={15} /> Reply</button>
        {cc && <button type="button" className={styles.quiet} onClick={() => onReply({ ...seed, cc })}><ReplyAll size={16} /> Reply all</button>}
      </div>}
    </>
  );
}

export function Conversation({ threadKey, account, unread, marking, onMark, onBack, onReply }: {
  threadKey: string;
  account: string;
  unread: boolean;
  marking: boolean;
  onMark: () => void;
  onBack: () => void;
  onReply: (seed: ComposeSeed) => void;
}) {
  const [thread, setThread] = useState<Thread | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const earlierGuard = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const abort = new AbortController();
    mailboxRequest<Thread>(`/thread?key=${encodeURIComponent(threadKey)}`, { signal: abort.signal })
      .then((result) => {
        if (!abort.signal.aborted) { setThread(result); setError(""); }
      })
      .catch((cause) => { if (!abort.signal.aborted) setError(messageFor(cause)); });
    return () => abort.abort();
  }, [threadKey, version]);

  const ready = Boolean(thread);
  useEffect(() => {
    if (ready) heading.current?.focus();
  }, [ready]);

  async function loadEarlier() {
    if (!thread?.nextBefore || earlierGuard.current) return;
    earlierGuard.current = true;
    setLoadingEarlier(true);
    try {
      const params = new URLSearchParams({ key: threadKey, before: thread.nextBefore });
      const older = await mailboxRequest<Thread>(`/thread?${params}`);
      setThread({ messages: [...older.messages, ...thread.messages], nextBefore: older.nextBefore });
      setError("");
    } catch (cause) { setError(messageFor(cause)); }
    finally { earlierGuard.current = false; setLoadingEarlier(false); }
  }

  const messages = thread?.messages ?? [];
  const latest = messages[messages.length - 1];
  const hasIncoming = messages.some((item) => item.direction === "INBOUND");
  return (
    <section className={styles.reader} aria-label="Conversation">
      <div className={styles.readerHead}>
        <button className={`${styles.quiet} ${styles.mobileBack}`} onClick={onBack}><ArrowLeft size={16} /> Message list</button>
        <div className={styles.readerHeading}>
          <h2 ref={heading} tabIndex={-1}>{latest ? latest.subject || "(No subject)" : "Conversation"}</h2>
          {hasIncoming && <button className={styles.icon} aria-label={unread ? "Mark conversation as read" : "Mark conversation as unread"}
            title={unread ? "Mark as read" : "Mark as unread"} disabled={marking} onClick={onMark}>
            {unread ? <MailOpen size={18} /> : <Mail size={18} />}
          </button>}
        </div>
      </div>
      {error && <div className={styles.alert} role="alert">{error}{" "}
        <button className={styles.quiet} onClick={() => thread ? void loadEarlier() : setVersion((v) => v + 1)}>Try again</button>
      </div>}
      {!thread && !error && <div className={styles.empty} role="status"><LoaderCircle className={styles.spin} size={22} /> Loading conversation…</div>}
      {thread && !messages.length && <div className={styles.empty}><Inbox size={28} /><strong>No messages in this conversation</strong></div>}
      {messages.length > 0 && <div className={styles.messages}>
        {thread?.nextBefore && <button className={styles.quiet} disabled={loadingEarlier} onClick={loadEarlier}>
          {loadingEarlier ? <LoaderCircle size={15} className={styles.spin} /> : <ChevronDown size={15} />} Load earlier messages
        </button>}
        {messages.map((item) => item.id === latest.id
          ? <article key={item.id} className={styles.message}><Message item={item} account={account} onReply={onReply} /></article>
          : <details key={item.id} className={styles.history}>
              <summary><span>{item.fromName || item.fromAddress || "Unknown sender"}</span>
                <time dateTime={item.occurredAt}>{mailDate(item.occurredAt)}</time></summary>
              <article className={styles.message}><Message item={item} account={account} onReply={onReply} /></article>
            </details>)}
      </div>}
    </section>
  );
}
