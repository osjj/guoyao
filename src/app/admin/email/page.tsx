import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { MailboxWorkspace } from "@/components/admin/mailbox/mailbox-workspace";
import { MailboxSettings } from "@/components/admin/mailbox-settings";

export const metadata: Metadata = { title: "Mailbox" };

export default async function AdminMailbox({ searchParams }: { searchParams: Promise<{ inquiry?: string }> }) {
  const admin = await requireAdmin();
  const { inquiry } = await searchParams;
  let initialCompose: { to: string; subject: string; inquiryId: string } | undefined;
  if (typeof inquiry === "string" && inquiry) {
    const record = await prisma.inquiry.findUnique({ where: { id: inquiry }, select: { email: true, productSku: true } });
    if (!record) notFound();
    initialCompose = { inquiryId: inquiry, to: record.email, subject: "Re: Your Guoyao Metal inquiry" + (record.productSku ? " - " + record.productSku : "") };
  }
  return <MailboxWorkspace key={inquiry || "mailbox"} adminId={admin.id} initialCompose={initialCompose} settings={<MailboxSettings />} />;
}
