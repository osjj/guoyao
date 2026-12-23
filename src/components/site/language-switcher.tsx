"use client";

import { Check, ChevronDown, Globe2 } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import { commonText } from "@/i18n/common";
import { languageNames, locales, localizedPath } from "@/i18n/routing";
import { useLocale } from "./locale-provider";
import styles from "./language-switcher.module.css";

export function LanguageSwitcher({ onOpen }: { onOpen: () => void }) {
  const locale = useLocale();
  const path = usePathname();
  const id = useId();
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [suffix, setSuffix] = useState<string | null>(null);
  const open = suffix !== null;
  const label = commonText(locale, "Language");

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setSuffix(null);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  return (
    <div
      className={styles.picker}
      ref={container}
      onBlur={(event) => {
        if (event.relatedTarget instanceof Node && !event.currentTarget.contains(event.relatedTarget)) setSuffix(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          setSuffix(null);
          trigger.current?.focus();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        className={styles.trigger}
        aria-expanded={open}
        aria-controls={id}
        aria-label={`${label} · ${languageNames[locale]}`}
        title={label}
        onClick={() => {
          if (!open) onOpen();
          setSuffix(open ? null : location.search + location.hash);
        }}
      >
        <Globe2 size={16} aria-hidden="true" />
        <span>{locale.toUpperCase()}</span>
        <ChevronDown size={13} aria-hidden="true" />
      </button>
      <div className={styles.options} id={id} hidden={!open} role="group" aria-label={label}>
        {locales.map((code) => (
          <a
            key={code}
            href={localizedPath(code, path) + (suffix ?? "")}
            hrefLang={code}
            lang={code}
            aria-current={code === locale ? "true" : undefined}
            onClick={(event) => {
              if (code === locale) {
                event.preventDefault();
                setSuffix(null);
                trigger.current?.focus();
              }
            }}
          >
            <bdi>{languageNames[code]}</bdi>
            {code === locale && <Check size={16} aria-hidden="true" />}
          </a>
        ))}
      </div>
    </div>
  );
}
