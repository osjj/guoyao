"use client";

import { createContext, useContext, useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { ArrowRight, ArrowUp, CheckCircle2, X } from "lucide-react";
import { EnvelopeSimple, WhatsappLogo } from "@phosphor-icons/react";
import { useLocale } from "./locale-provider";
import { commonText } from "@/i18n/common";
import { inquiryError, inquiryText, localizedInquiryMessage } from "@/i18n/inquiry";
import { inquiryAttribution, inquirySchema, SALES_EMAIL, type InquiryContext } from "@/lib/inquiries";
import { SALES_WHATSAPP_CONTACTS } from "@/lib/site-identity";
import { inquiryAnalytics } from "@/lib/inquiry-analytics";
import styles from "./inquiry-contact.module.css";
import { useDialogMotion } from "./use-dialog-motion";

const InquiryContextValue = createContext<(product?: InquiryContext, animate?: boolean) => void>(() => {});

export function InquiryButton({ children, className, product }: { children: ReactNode; className?: string; product?: InquiryContext }) {
  const open = useContext(InquiryContextValue);
  return <button type="button" className={className} onClick={event => open(product, event.detail > 0)} aria-haspopup="dialog">{children}</button>;
}

function WhatsAppContactPicker({
  showLabel,
  placement = "down",
}: {
  showLabel: boolean;
  placement?: "down" | "up";
}) {
  const [open, setOpen] = useState(false);
  const [animated, setAnimated] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const pointerType = useRef("");
  const locale = useLocale();
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setAnimated(false);
      setOpen(false);
      if (container.current?.contains(document.activeElement)) trigger.current?.focus();
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return <div
    ref={container}
    className={styles.headerWhatsappPicker}
    onKeyDownCapture={event => { if (event.key === "Tab") setAnimated(false); }}
    onPointerEnter={(event) => { if (event.pointerType === "mouse") { setAnimated(true); setOpen(true); } }}
    onPointerLeave={(event) => {
      if (event.pointerType === "mouse" && !event.currentTarget.contains(document.activeElement)) setOpen(false);
    }}
    onBlur={(event) => {
      if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) { setAnimated(false); setOpen(false); }
    }}
  >
    <button
      ref={trigger}
      type="button"
      className={`${styles.headerContactBtn} ${styles.headerWhatsappBtn}`}
      aria-label={inquiryText(locale, "Choose a WhatsApp number")}
      aria-expanded={open}
      aria-controls={panelId}
      title={inquiryText(locale, "Chat on WhatsApp")}
      onPointerDown={(event) => { pointerType.current = event.pointerType; }}
      onClick={(event) => { setAnimated(event.detail > 0); setOpen((current) => event.detail > 0 && pointerType.current === "mouse" ? true : !current); }}
    >
      <WhatsappLogo size={17} weight="regular" aria-hidden="true" />
      {showLabel && <span className={styles.headerContactLabel}>WhatsApp</span>}
    </button>
    <div
      id={panelId}
      className={placement === "down" ? styles.headerWhatsappPanel : styles.whatsappPanel}
      hidden={!open}
      inert={!open}
      data-motion={animated}
    >
      <div className={styles.headerWhatsappChoices}>
        <p>{inquiryText(locale, "Chat on WhatsApp")}</p>
        {SALES_WHATSAPP_CONTACTS.map(({ phone, href }) => <a key={href} href={href} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp ${phone}`}>
          <WhatsappLogo size={18} weight="regular" aria-hidden="true" /><bdi dir="ltr">{phone}</bdi>
        </a>)}
      </div>
    </div>
  </div>;
}

export function HeaderContactBar() {
  const locale = useLocale();
  const pathname = usePathname();
  return (
    <div className={styles.headerContactGroup} role="group" aria-label={inquiryText(locale, "Direct contact")} data-contact-location="header_bar">
      <a
        href={`mailto:${SALES_EMAIL}`}
        className={styles.headerContactBtn}
        aria-label={`${inquiryText(locale, "Email")} ${SALES_EMAIL}`}
        title={SALES_EMAIL}
      >
        <EnvelopeSimple size={17} weight="regular" aria-hidden="true" />
        <span className={styles.headerContactLabel}>{inquiryText(locale, "Email")}</span>
      </a>
      <WhatsAppContactPicker key={pathname} showLabel placement="down" />
    </div>
  );
}

export function InquiryProvider({ children }: { children: ReactNode }) {
  const locale = useLocale();
  const pathname = usePathname();
  const [request, setRequest] = useState<{ id: string; product?: InquiryContext; sourcePath: string; productSlug?: string; animate: boolean } | null>(null);
  const [showBackToTop, setShowBackToTop] = useState(false);

  useEffect(() => {
    const threshold = 360;
    const syncScroll = () => {
      setShowBackToTop(window.scrollY > threshold);
    };
    syncScroll();
    window.addEventListener("scroll", syncScroll, { passive: true });
    window.addEventListener("resize", syncScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", syncScroll);
      window.removeEventListener("resize", syncScroll);
    };
  }, [pathname]);

  useEffect(() => {
    function trackContact(event: MouseEvent) {
      if (event.defaultPrevented || (event.type === "click" ? event.button !== 0 : event.button !== 1)) return;
      const target = event.target instanceof Element ? event.target : null;
      const link = target?.closest<HTMLAnchorElement>("a[href]");
      if (!link) return;
      const location = link.closest<HTMLElement>("[data-contact-location]")?.dataset.contactLocation
        || (link.closest("footer") ? "footer" : "page_content");
      inquiryAnalytics.trackContactClick({ href: link.href, sourcePath: window.location.pathname, location });
    }
    document.addEventListener("click", trackContact);
    document.addEventListener("auxclick", trackContact);
    return () => {
      document.removeEventListener("click", trackContact);
      document.removeEventListener("auxclick", trackContact);
    };
  }, []);

  function scrollToTop() {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
  }

  function open(product?: InquiryContext, animate = true) {
    const context = inquiryAttribution(pathname, window.location.search, product);
    setRequest({ id: crypto.randomUUID(), sourcePath: context.sourcePath, productSlug: context.productSlug, animate,
      product: product ? { ...product, slug: context.productSlug, brief: context.brief } : undefined });
  }
  return <InquiryContextValue.Provider value={open}>
    {children}
    <div className={styles.backToTopDock} data-visible={showBackToTop}>
      <button
        type="button"
        className={styles.backToTopBtn}
        onClick={scrollToTop}
        aria-label={commonText(locale, "Back to top")}
        title={commonText(locale, "Back to top")}
        tabIndex={showBackToTop ? 0 : -1}
        aria-hidden={!showBackToTop}
      >
        <ArrowUp size={19} aria-hidden="true" />
        <span aria-hidden="true">{commonText(locale, "Top")}</span>
      </button>
    </div>
    {request && <InquiryModal key={request.id} submissionId={request.id} product={request.product} sourcePath={request.sourcePath} productSlug={request.productSlug} animateOpen={request.animate} onClose={() => setRequest(null)} />}
  </InquiryContextValue.Provider>;
}

function InquiryModal({ submissionId, product, sourcePath, productSlug, animateOpen, onClose }: { submissionId: string; product?: InquiryContext; sourcePath: string; productSlug?: string; animateOpen: boolean; onClose: () => void }) {
  const locale = useLocale();
  const { dialog, close } = useDialogMotion(animateOpen, onClose);
  const [regions] = useState(() => new Intl.DisplayNames([locale], { type: "region" }));
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");
  const [values, setValues] = useState({ email: "", countryCode: "", phone: "", name: "", companyName: "", message: localizedInquiryMessage(locale, product), website: "" });

  function change(field: keyof typeof values, value: string) { setValues((current) => ({ ...current, [field]: value })); }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    setError("");
    const parsed = inquirySchema.safeParse({ ...values, email: values.email.trim(), submissionId, sourcePath, productSlug });
    if (!parsed.success) { setError(parsed.error.issues[0].message); return; }
    submitting.current = true;
    setBusy(true);
    try {
      const response = await fetch("/api/inquiries", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(parsed.data), signal: AbortSignal.timeout(20000) });
      const result = await response.json();
      if (!response.ok || !result.success) throw new Error(result.error || "Your request could not be saved. Please try again.");
      setSuccess(true);
      inquiryAnalytics.trackSavedInquiry({ responseOk: response.ok, result, submissionId, sourcePath });
    } catch (cause) {
      setError(cause instanceof Error && cause.name !== "TimeoutError" ? cause.message : "The request timed out. Please retry; your inquiry will not be saved twice.");
    } finally { submitting.current = false; setBusy(false); }
  }

  return <dialog ref={dialog} className={styles.dialog} aria-labelledby="inquiry-title" aria-describedby={success ? "inquiry-received" : "inquiry-description"} onCancel={(event) => { event.preventDefault(); if (!busy) close(false); }} onClick={(event) => { if (event.target === event.currentTarget && !busy) close(event.detail > 0); }}>
    <div className={styles.panel}>
      <button type="button" className={styles.close} aria-label={inquiryText(locale, "Close inquiry")} disabled={busy} onClick={event => close(event.detail > 0)}><X size={23} /></button>
      {success ? <div className={styles.success} role="status">
        <CheckCircle2 size={48} aria-hidden="true" />
        <p className={styles.kicker}>{inquiryText(locale, "A CONVERSATION BEGINS")}</p>
        <h2 id="inquiry-title">{inquiryText(locale, "Your project enquiry")}<br /> {inquiryText(locale, "has been received.")}</h2>
        <p id="inquiry-received">{inquiryText(locale, "Thank you for sharing the details. Your message and contact information have been saved for our team to review.")}</p>
        <button type="button" className={styles.submit} onClick={event => close(event.detail > 0)}>{inquiryText(locale, "Continue exploring")} <ArrowRight size={18} /></button>
      </div> : <>
        <div className={styles.intro}>
          <p className={styles.kicker}>{inquiryText(locale, "LET’S TALK MATERIALS")}</p>
          <h2 id="inquiry-title">{inquiryText(locale, "Start with")}<br /> {inquiryText(locale, "an idea.")}</h2>
          <p id="inquiry-description" className={styles.description}>{inquiryText(locale, "Tell us about the space, the material, and the detail you have in mind.")}</p>
          <div className={styles.directContact} data-contact-location="inquiry_form">
            <span>{inquiryText(locale, "Prefer a direct conversation?")}</span>
            <a href={`mailto:${SALES_EMAIL}`}><EnvelopeSimple size={18} aria-hidden="true" />{SALES_EMAIL}</a>
            {SALES_WHATSAPP_CONTACTS.map(({ phone, href }) => <a key={href} href={href} target="_blank" rel="noopener noreferrer"><WhatsappLogo size={19} aria-hidden="true" /><bdi dir="ltr">{phone}</bdi></a>)}
          </div>
          <p className={styles.note}>{inquiryText(locale, "Project context is a good place to begin. Drawings, dimensions and finish references can follow in the conversation.")}</p>
        </div>
        <form className={styles.form} noValidate={locale !== "en"} onSubmit={submit} aria-busy={busy}>
          {product && <p className={styles.product}>{product.name}{product.sku ? ` · ${product.sku}` : ""}</p>}
          <fieldset disabled={busy} className={styles.fields}>
            <label className={`${styles.field} ${styles.fullWidth}`}><span>{inquiryText(locale, "Email")} <b>*</b></span><div className={styles.inputWrap}>
              <input autoFocus dir="ltr" name="email" type="email" autoComplete="email" required maxLength={100} placeholder="you@company.com" value={values.email} onChange={(e) => change("email", e.target.value)} />
            </div></label>
            <label className={styles.field}><span>{inquiryText(locale, "Name")} <b>*</b></span><div className={styles.inputWrap}><input dir="auto" name="name" autoComplete="name" required maxLength={100} placeholder={inquiryText(locale, "Your name")} value={values.name} onChange={(e) => change("name", e.target.value)} /></div></label>
            <label className={styles.field}><span>{inquiryText(locale, "Company")} <em>{inquiryText(locale, "(optional)")}</em></span><div className={styles.inputWrap}><input dir="auto" name="companyName" autoComplete="organization" maxLength={200} placeholder={inquiryText(locale, "Company or studio")} value={values.companyName} onChange={(e) => change("companyName", e.target.value)} /></div></label>
            <div className={`${styles.field} ${styles.fullWidth}`}><label htmlFor="inquiry-phone">{inquiryText(locale, "Mobile / WhatsApp")} <em>{inquiryText(locale, "(optional)")}</em></label>
              <div className={styles.phoneRow}>
                <input name="countryCode" aria-label={inquiryText(locale, "Country calling code")} type="tel" list="inquiry-country-codes" placeholder={inquiryText(locale, "Code")} autoComplete="tel-country-code" maxLength={5} value={values.countryCode} onChange={(e) => change("countryCode", e.target.value)} />
                <datalist id="inquiry-country-codes">
                  {[["+1", "US", "CA"], ["+44", "GB"], ["+86", "CN"], ["+91", "IN"], ["+971", "AE"], ["+966", "SA"], ["+20", "EG"], ["+49", "DE"], ["+33", "FR"], ["+61", "AU"], ["+55", "BR"], ["+27", "ZA"], ["+234", "NG"], ["+7", "RU", "KZ"], ["+90", "TR"], ["+62", "ID"], ["+60", "MY"], ["+65", "SG"], ["+81", "JP"], ["+82", "KR"]].map(([code, ...countries]) => (
                    <option key={code} value={code}>{countries.map((country) => regions.of(country)).join(" / ")}</option>
                  ))}
                </datalist>
                <div className={styles.inputWrap}><input id="inquiry-phone" name="phone" type="tel" autoComplete="tel-national" maxLength={100} placeholder={inquiryText(locale, "Mobile number")} value={values.phone} onChange={(e) => change("phone", e.target.value)} /></div>
              </div>
              <p className={styles.hint}>{inquiryText(locale, "Select or enter your country code, e.g. +86.")}</p>
            </div>
            <label className={`${styles.field} ${styles.fullWidth}`}><span>{inquiryText(locale, "Project details")} <b>*</b></span><div className={styles.inputWrap}><textarea dir="auto" name="message" required maxLength={1000} rows={product?.brief ? 8 : 5} placeholder={inquiryText(locale, "Share your project context, materials, approximate dimensions, and the finish you have in mind.")} value={values.message} onChange={(e) => change("message", e.target.value)} /><small>{values.message.length}/1000</small></div></label>
            <label className={styles.trap} aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" name="website" value={values.website} onChange={(e) => change("website", e.target.value)} /></label>
          </fieldset>
          {error && <p className={styles.error} role="alert">{inquiryError(locale, error)}</p>}
          <button className={styles.submit} type="submit" disabled={busy}>{inquiryText(locale, busy ? "Sending your enquiry…" : "Send project enquiry")}<ArrowRight size={20} aria-hidden="true" /></button>
          <p className={styles.privacy}>{inquiryText(locale, "We use your contact details to respond to this inquiry.")}</p>
        </form>
      </>}
    </div>
  </dialog>;
}
