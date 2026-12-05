"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDownLeft, ArrowLeft, ArrowUpRight, ChevronDown, Download, FileText, Inbox,
  LoaderCircle, Mail, MailOpen, MessagesSquare, Paperclip, Reply, ReplyAll,
} from "lucide-react";
import type { MailboxItem } from "@/lib/mailbox/types";
import { fileSize, mailDate, mailboxRequest, messageFor } from "./client";
import type { ComposeSeed } from "./compose";
import { replyRecipients } from "./reply-recipients";
import shared from "./mailbox.module.css";
import styles from "./conversation.module.css";

type Thread = { messages: MailboxItem[]; nextBefore: string | null };
const recentMessageCount = 3;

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

function replySeed(item: MailboxItem, to: string): ComposeSeed {
  const subject = /^re:/i.test(item.subject) ? item.subject : `Re: ${item.subject}`;
  return { to, subject: subject.slice(0, 300), replyToId: item.id };
}

function canReply(item: MailboxItem) {
  return item.status === "RECEIVED" || item.status === "SENT";
}

function Message({ item, ownAddresses, expanded, onReply }: {
  item: MailboxItem;
  ownAddresses: readonly string[];
  expanded: boolean;
  onReply: (seed: ComposeSeed) => void;
}) {
  const [plain, setPlain] = useState(false);
  const { to, cc } = replyRecipients(item, ownAddresses);
  const seed = replySeed(item, to);
  const incoming = item.direction === "INBOUND";
  const Direction = incoming ? ArrowDownLeft : ArrowUpRight;
  const directionLabel = incoming ? "收到" : item.status === "SENT" ? "已发" : "发件";
  const sender = item.fromName || item.fromAddress || "未知发件人";

  return (
    <article className={styles.message} data-direction={item.direction}>
      <details className={styles.messageDisclosure} open={expanded}>
        <summary className={styles.messageHeader}>
          <span className={styles.directionIcon}><Direction size={18} aria-hidden="true" /></span>
          <span className={styles.senderInfo}>
            <span className={styles.senderLine}><strong>{sender}</strong>
              <time dateTime={item.occurredAt}>{mailDate(item.occurredAt, true)}</time>
            </span>
            <span className={styles.messageMeta}>
              <span className={styles.direction}>{directionLabel}</span>
              {item.attachments.length > 0 && <span className={styles.fileCount} role="img" aria-label={`${item.attachments.length} 个附件`}>
                <Paperclip size={12} aria-hidden="true" />{item.attachments.length}
              </span>}
              <span className={styles.senderAddress}>{item.fromName && item.fromAddress}</span>
              <span className={styles.snippet}>{item.body.trim() || item.subject}</span>
            </span>
          </span>
          <ChevronDown className={styles.chevron} size={16} aria-hidden="true" />
        </summary>
        <div className={styles.messageContent}>
          <div className={styles.messageTools}>
            <details className={styles.addressDetails}>
              <summary>收发详情</summary>
              <dl>
                <div><dt>主题 </dt><dd>{item.subject || "（无主题）"}</dd></div>
                <div><dt>发件人 </dt><dd>{item.fromName ? `${sender} <${item.fromAddress}>` : sender}</dd></div>
                <div><dt>收件人 </dt><dd>{item.toAddresses.join(", ") || "未提供收件人"}</dd></div>
                {item.ccAddresses.length > 0 && <div><dt>抄送 </dt><dd>{item.ccAddresses.join(", ")}</dd></div>}
                {item.replyTo && item.replyTo !== item.fromAddress && <div><dt>回复地址 </dt><dd>{item.replyTo}</dd></div>}
              </dl>
            </details>
            {item.previewHtml && <div className={styles.bodyModes} role="group" aria-label="正文显示方式">
              <button type="button" aria-pressed={!plain} onClick={() => setPlain(false)}>原样式</button>
              <button type="button" aria-pressed={plain} onClick={() => setPlain(true)}>纯文本</button>
            </div>}
          </div>
          {item.status === "UNKNOWN" && <p className={styles.delivery}>投递状态未确认。再次发送前请检查发件邮箱。</p>}
          {item.status === "SENDING" && <p className={styles.delivery}>正在发送</p>}
          {item.status === "FAILED" && <p className={styles.delivery}>发送失败</p>}
          {item.rejectedAddresses?.length > 0 && <p className={styles.delivery}>邮件服务器拒绝了这些收件人 {item.rejectedAddresses.join(", ")}</p>}
          {item.previewHtml && !plain
            ? <div dir="auto" className={styles.formattedBody} dangerouslySetInnerHTML={{ __html: item.previewHtml }} />
            : <div dir="auto" className={styles.body}>{item.body ? messageText(item.body) : item.attachments.length ? "正文为空，附件见下方。" : "这封邮件没有可显示的正文。"}</div>}
          {item.attachments.length > 0 && <ul className={styles.attachments} aria-label="邮件附件">
            {item.attachments.map((file) => <li key={file.id}>
              <a className={styles.attachment} href={`/api/admin/mailbox/attachments/${encodeURIComponent(file.id)}`} download>
                <span className={styles.fileIcon}><FileText size={16} aria-hidden="true" /></span>
                <span className={styles.fileInfo}><strong title={file.filename}>{file.filename}</strong><small>{fileSize(file.size)}</small></span>
                <Download size={14} aria-hidden="true" />
              </a>
            </li>)}
          </ul>}
          {seed.to && canReply(item) && <div className={styles.replyActions}>
            <button type="button" className={styles.replyButton} onClick={() => onReply(seed)}><Reply size={15} aria-hidden="true" /> 回复此邮件</button>
            {cc && <button type="button" className={shared.quiet} onClick={() => onReply({ ...seed, cc })}><ReplyAll size={16} aria-hidden="true" /> 回复全部</button>}
          </div>}
        </div>
      </details>
    </article>
  );
}

export function Conversation({ threadKey, ownAddresses, unread, marking, knownIncoming, focusOnOpen = true, onMark, onBack, onReply }: {
  threadKey: string;
  ownAddresses: readonly string[];
  unread: boolean;
  marking: boolean;
  knownIncoming?: boolean;
  focusOnOpen?: boolean;
  onMark: () => void;
  onBack: () => void;
  onReply: (seed: ComposeSeed) => void;
}) {
  const [thread, setThread] = useState<Thread | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const [loadingEarlier, setLoadingEarlier] = useState(false);
  const [showEarlier, setShowEarlier] = useState(false);
  const earlierGuard = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const backButton = useRef<HTMLButtonElement>(null);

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
    const title = heading.current;
    if (!ready || !focusOnOpen || !title) return;
    title.focus({ preventScroll: true });
    if (backButton.current?.offsetWidth) {
      const { top, bottom } = title.getBoundingClientRect();
      if (top < 0 || bottom > window.innerHeight) title.scrollIntoView({ block: "nearest" });
    }
  }, [ready, focusOnOpen]);

  async function loadEarlier() {
    if (!thread?.nextBefore || earlierGuard.current) return;
    earlierGuard.current = true;
    setLoadingEarlier(true);
    try {
      const params = new URLSearchParams({ key: threadKey, before: thread.nextBefore });
      const older = await mailboxRequest<Thread>(`/thread?${params}`);
      setThread({ messages: [...older.messages, ...thread.messages], nextBefore: older.nextBefore });
      setShowEarlier(true);
      setError("");
    } catch (cause) { setError(messageFor(cause)); }
    finally { earlierGuard.current = false; setLoadingEarlier(false); }
  }

  const messages = thread?.messages ?? [];
  const earlierCount = messages.length - recentMessageCount;
  const visibleMessages = showEarlier ? messages : messages.slice(-recentMessageCount);
  const latest = messages[messages.length - 1];
  const hasIncoming = ready && (knownIncoming || messages.some((item) => item.direction === "INBOUND"));
  const quickParent = messages.findLast((item) => item.direction === "INBOUND" && canReply(item) && replyRecipients(item, ownAddresses).to)
    ?? messages.findLast((item) => canReply(item) && replyRecipients(item, ownAddresses).to);
  const quickReply = quickParent && replySeed(quickParent, replyRecipients(quickParent, ownAddresses).to);
  const title = latest ? latest.subject || "（无主题）" : "邮件会话";

  return (
    <section className={styles.reader} aria-label="当前邮件会话">
      <header className={styles.readerHead}>
        <div className={styles.readerTitle}>
          <button ref={backButton} type="button" className={`${shared.icon} ${styles.mobileBack}`} onClick={onBack} aria-label="返回会话列表" title="返回会话列表">
            <ArrowLeft size={16} aria-hidden="true" />
          </button>
          <div className={styles.readerHeading}>
            <h2 ref={heading} tabIndex={-1} title={title}>{title}</h2>
            {messages.length > 0 && <p><MessagesSquare size={14} aria-hidden="true" />
              {thread?.nextBefore ? "最近 " : ""}{messages.length} 封邮件
            </p>}
          </div>
        </div>
        <div className={styles.readerActions}>
          {hasIncoming && <button type="button" className={shared.icon} aria-label={unread ? "将会话标为已读" : "将会话标为未读"}
            title={unread ? "标为已读" : "标为未读"} disabled={marking} onClick={onMark}>
            {unread ? <MailOpen size={17} aria-hidden="true" /> : <Mail size={17} aria-hidden="true" />}
          </button>}
          {quickReply && <button type="button" className={styles.replyButton} aria-label="快速回复" title="快速回复" onClick={() => onReply(quickReply)}>
            <Reply size={17} aria-hidden="true" /><span>回复</span>
          </button>}
        </div>
      </header>
      <div className={styles.messages} aria-busy={(!thread && !error) || loadingEarlier}>
        {error && <div className={shared.alert} role="alert">{error}{" "}
          <button type="button" className={shared.quiet} onClick={() => thread ? void loadEarlier() : setVersion((v) => v + 1)}>重试</button>
        </div>}
        {!thread && !error && <div className={shared.empty} role="status"><LoaderCircle className={shared.spin} size={22} aria-hidden="true" /> 正在加载邮件往来…</div>}
        {thread && !messages.length && <div className={shared.empty}><Inbox size={28} aria-hidden="true" /><strong>此会话暂无邮件</strong></div>}
        {(earlierCount > 0 || thread?.nextBefore) && <div className={styles.historyActions}>
          {earlierCount > 0 && <button type="button" className={shared.quiet} aria-expanded={showEarlier} onClick={() => setShowEarlier((current) => !current)}>
            <MessagesSquare size={15} aria-hidden="true" /> {showEarlier ? "收起" : "查看"}较早的 {earlierCount} 封邮件
          </button>}
          {thread?.nextBefore && <button type="button" className={shared.quiet} disabled={loadingEarlier} onClick={loadEarlier}>
            {loadingEarlier ? <LoaderCircle size={15} className={shared.spin} aria-hidden="true" /> : <ChevronDown size={15} aria-hidden="true" />} 加载更早的邮件
          </button>}
        </div>}
        {visibleMessages.map((item) => <Message key={item.id} item={item} ownAddresses={ownAddresses}
          expanded={item.id === latest.id} onReply={onReply} />)}
      </div>
    </section>
  );
}
