import type { Metadata } from "next";
import { SiteDocument, metadata as baseMetadata } from "@/app/site-document";
import Link from "next/link";
import { BookOpenText, Boxes, ClipboardCheck, FolderTree, LayoutDashboard, LibraryBig, LogOut, Mail, MoveUpRight, ShieldCheck, MessageSquareText } from "lucide-react";
import { logoutAdmin } from "@/actions/admin-auth";
import { Logo } from "@/components/site/logo";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { getCurrentAdmin } from "@/lib/admin-auth";

export { viewport } from "@/app/site-document";

export const metadata: Metadata = {
  ...baseMetadata,
  title: "Admin | GUOYAO METAL",
  robots: { index: false, follow: false },
};

const adminNavigation = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Boxes },
  { href: "/admin/inquiries", label: "Inquiries", icon: MessageSquareText },
  { href: "/admin/email", label: "Mailbox", icon: Mail },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/imports", label: "Product Import", icon: ClipboardCheck },
  { href: "/admin/imports/garbo-categories", label: "Garbo Categories", icon: LibraryBig },
  { href: "/admin/blog", label: "Blog", icon: BookOpenText },
  { href: "/admin/case-studies", label: "Case Studies", icon: ClipboardCheck },
] as const;

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <SiteDocument><AdminWorkspace>{children}</AdminWorkspace></SiteDocument>;
}

async function AdminWorkspace({ children }: { children: React.ReactNode }) {
  const admin = await getCurrentAdmin();

  if (!admin) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-[#eef0ed] text-[var(--ink)] lg:grid lg:grid-cols-[17rem_1fr]">
      <AdminSidebar logo={<Logo />}>
        <nav aria-label="Administration" className="mt-4 grid grid-cols-2 gap-1 lg:mt-6 lg:flex lg:min-h-0 lg:flex-1 lg:flex-col lg:gap-2 lg:overflow-x-hidden lg:overflow-y-auto lg:overscroll-contain">
          {adminNavigation.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="flex shrink-0 items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold text-white/70 transition hover:bg-white/10 hover:text-white"
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-6 space-y-3 border-t border-white/15 pt-6 lg:shrink-0">
          <div className="flex items-center gap-3 rounded-2xl bg-white/10 px-4 py-3">
            <ShieldCheck className="size-4 shrink-0 text-[var(--acid)]" aria-hidden="true" />
            <div className="min-w-0">
              <strong className="block truncate text-xs">{admin.name || "Administrator"}</strong>
              <span className="block truncate text-[0.68rem] text-white/55">{admin.email}</span>
            </div>
          </div>
          <Link href="/" className="flex items-center justify-between rounded-2xl border border-white/15 px-4 py-3 text-sm font-bold text-white/70 hover:text-[var(--acid)]">
            View public site
            <MoveUpRight className="size-4" aria-hidden="true" />
          </Link>
          <form action={logoutAdmin}>
            <button type="submit" className="flex w-full items-center justify-between rounded-2xl border border-white/15 px-4 py-3 text-sm font-bold text-white/70 hover:text-[var(--acid)]">
              Sign out
              <LogOut className="size-4" aria-hidden="true" />
            </button>
          </form>
        </div>
      </AdminSidebar>
      <main className="min-w-0 p-4 sm:p-7 lg:p-10">{children}</main>
    </div>
  );
}
