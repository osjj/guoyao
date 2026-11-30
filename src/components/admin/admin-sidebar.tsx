"use client";

import { useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";

export function AdminSidebar({ logo, children }: { logo: ReactNode; children: ReactNode }) {
  const path = usePathname();
  const [expandedAt, setExpandedAt] = useState<string | null>(null);
  const expanded = expandedAt === path;
  const Icon = expanded ? X : Menu;
  return <aside className="border-b border-[var(--line)] bg-[var(--ink)] p-3 text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-b-0 lg:border-r lg:border-white/10 lg:p-6">
    <div className="flex items-center justify-between gap-3 lg:block lg:shrink-0">
      <div className="rounded-xl bg-[var(--paper)] px-3 py-1 [&_strong]:text-[15px]! [&_strong+span]:text-[5.7px]! lg:rounded-2xl lg:px-4 lg:py-3">{logo}</div>
      <button type="button" aria-controls="admin-navigation" aria-expanded={expanded}
        onClick={() => setExpandedAt(expanded ? null : path)}
        className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-3 py-2.5 text-sm font-semibold lg:hidden">
        <Icon size={17} aria-hidden="true" /> Menu
      </button>
    </div>
    <div id="admin-navigation" className={`${expanded ? "block" : "hidden"} lg:flex lg:min-h-0 lg:flex-1 lg:flex-col`}
      onClick={event => { if (event.target instanceof Element && event.target.closest("a")) setExpandedAt(null); }}>
      {children}
    </div>
  </aside>;
}
