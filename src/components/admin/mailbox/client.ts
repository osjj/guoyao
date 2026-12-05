export class MailboxError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

const mailboxMessages = new Map([
  ["Sign in to your admin account.", "请登录管理后台后继续。"],
  ["Open the mailbox on this site and try again.", "请从当前网站的后台打开企业邮箱后重试。"],
  ["The mailbox could not complete this request. Check the connection and database setup.", "邮箱操作失败。请检查邮箱连接和数据库配置。"],
  ["This request is too large.", "请求内容超出大小限制。"],
  ["Missing request body.", "请求缺少内容，请重试。"],
  ["Invalid JSON request.", "请求格式无效，请重试。"],
  ["Invalid read state.", "无法更新邮件的已读状态。"],
  ["Invalid conversation.", "会话无效，请刷新列表后重试。"],
  ["Invalid message page.", "无法加载此页历史邮件，请重新打开会话。"],
  ["Conversation not found.", "未找到此会话，请刷新列表。"],
  ["Connect an incoming mailbox first.", "请先配置收信连接。"],
  ["Configure the incoming IMAP connection before syncing.", "请先配置 IMAP 收信连接。"],
  ["The mailbox changed during sync. Refresh and sync again.", "邮箱在同步期间发生变化，请刷新后重新同步。"],
  ["The provider did not return a valid read-only mailbox. Sync again after checking the folder.", "邮箱服务商未返回可用的只读文件夹。请检查文件夹设置后重新同步。"],
  ["The mailbox search was interrupted. Sync again to resume.", "邮件检索中断。请重新同步以继续。"],
  ["The mailbox connection closed. Sync again to resume.", "邮箱连接已关闭。请重新同步以继续。"],
  ["Incomplete message headers. Sync again to resume.", "邮件头未完整下载。请重新同步以继续。"],
  ["The mailbox connection closed during download. Sync again to resume.", "下载邮件时连接中断。请重新同步以继续。"],
  ["A message download was incomplete. Sync again to resume.", "有邮件未完整下载。请重新同步以继续。"],
  ["Another sync advanced this mailbox. Refresh to see its progress.", "另一个同步任务已更新进度，请刷新列表查看。"],
  ["A sync is already running for this mailbox. Refresh to see its progress.", "邮箱正在同步，请刷新列表查看进度。"],
  ["Inbox synced. The provider's Sent folder could not be identified. Set its exact folder name to import sent mail.", "收件箱已同步。系统未能识别发件文件夹，请在服务器上配置准确的文件夹名称以导入已发邮件。"],
  ["Mailbox sync could not finish. Check the IMAP connection and try again. Completed messages are saved.", "同步未能完成。已导入的邮件已保存，请检查 IMAP 连接后重试。"],
  ["Enter a provider, login and app password.", "请选择服务商，并填写登录账号和应用专用密码。"],
  ["Choose one of the available providers.", "请选择列表中的邮箱服务商。"],
  ["Could not verify and save this connection. Check the provider, app password and server configuration.", "连接验证失败。请检查服务商、应用专用密码和服务器配置。"],
  ["Choose a connection.", "请选择要操作的连接。"],
  ["Enter your full @qq.com email address for the QQ Mail outgoing connection.", "请为 QQ 发信连接填写完整的 @qq.com 邮箱地址。"],
  ["Reconnect the outgoing provider to verify its sender address.", "请重新连接发信服务商并验证发件地址。"],
  ["Use the mailbox composer to send a message.", "请从「写邮件」窗口发送邮件。"],
  ["Invalid message upload.", "邮件内容上传失败，请检查附件后重试。"],
  ["This send request already belongs to a different message. Reopen the composer before sending.", "此发送请求已关联另一封邮件。请重新打开写信窗口后再发送。"],
  ["Configure the Guoyao SMTP sender before sending.", "请先在「邮箱连接」中配置 SMTP 发信服务。"],
  ["The sending address has changed. Refresh the mailbox and review the From address before sending.", "发件地址已更改。请刷新邮箱并确认发件人后再发送。"],
  ["The message you are replying to is unavailable.", "无法找到要回复的邮件，请重新打开会话。"],
  ["The delivery result could not be recorded. Check the sent mailbox before starting another send.", "发送结果未能保存。请先检查发件邮箱，再决定是否重发。"],
  ["Enter valid email addresses separated by commas.", "请输入有效的邮箱地址。多个地址请用英文逗号分隔。"],
  ["Choose files to attach.", "请选择要添加的附件。"],
  ["An inline image does not match the message. Remove it and insert it again.", "正文图片与邮件内容不匹配，请删除该图片后重新插入。"],
  ["Choose at most 10 attachments and inline images in total.", "附件和正文图片合计最多 10 个。"],
  ["Attachments and inline images must total 10 MiB or less.", "附件和正文图片的总大小不能超过 10 MB。"],
  ["An inline image is missing. Insert it again before sending.", "正文中有图片缺失，请重新插入后发送。"],
  ["Rename the attachment before sending.", "请重命名附件后再发送。"],
  ["Insert a valid PNG, JPEG, GIF or WebP image (up to 64 megapixels across its frames).", "请插入有效的 PNG、JPEG、GIF 或 WebP 图片，所有帧合计最多 6,400 万像素。"],
  ["Reopen the composer and try again.", "请重新打开写信窗口后重试。"],
  ["Enter at least one To address and at most 50 recipients in total.", "请至少填写一位收件人。收件人与抄送合计最多 50 人。"],
  ["The formatted body contains an invalid character.", "格式化正文包含无效字符，请检查后重试。"],
  ["An inline image reference is invalid. Insert the image again.", "正文图片引用无效，请重新插入该图片。"],
  ["Shorten the formatted message before sending.", "请缩短格式化正文后再发送。"],
  ["Enter a single-line subject.", "请填写单行邮件主题。"],
  ["Enter a message before sending.", "请填写邮件正文后再发送。"],
  ["The message body can contain up to 100,000 characters.", "邮件正文最多 100,000 个字符。"],
]);

const fieldNames = new Map([
  ["requestId", "发送请求编号"], ["to", "收件人"], ["cc", "抄送"], ["subject", "主题"],
  ["bodyHtml", "格式化正文"], ["body", "正文"], ["replyToId", "回复邮件编号"],
]);

export function mailboxMessage(message: string) {
  const translation = mailboxMessages.get(message);
  if (translation) return translation;
  const limit = /^Check the (\w+) field\. The limit is ([\d,]+) characters\.$/.exec(message);
  if (limit) return `请检查「${fieldNames.get(limit[1]) || limit[1]}」字段，最多 ${limit[2]} 个字符。`;
  return message;
}

export async function mailboxRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/admin/mailbox${path}`, {
    credentials: "same-origin",
    cache: "no-store",
    ...init,
  });
  if (response.status === 401 || response.redirected) {
    throw new MailboxError("管理后台登录已过期，请重新登录后继续。", 401);
  }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result) {
    throw new MailboxError(typeof result?.error === "string" ? mailboxMessage(result.error) : "邮箱操作失败，请重试。", response.status);
  }
  return result as T;
}

export function messageFor(error: unknown) {
  return error instanceof MailboxError ? error.message : "无法连接邮箱。请检查网络后重试。";
}

const dateOptions = { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "Asia/Shanghai" } as const;
const timeOptions = { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Asia/Shanghai" } as const;
const shortDate = new Intl.DateTimeFormat("zh-CN", dateOptions);
const shortTime = new Intl.DateTimeFormat("zh-CN", timeOptions);
const fullDate = new Intl.DateTimeFormat("zh-CN", { ...dateOptions, ...timeOptions });

export function mailDate(value: string, full = false) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  if (full) return fullDate.format(date);
  const day = shortDate.format(date);
  return day === shortDate.format(new Date()) ? shortTime.format(date) : day;
}

export function fileSize(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  return bytes > 0 ? `${Math.ceil(bytes / 1024)} KB` : "0 B";
}
