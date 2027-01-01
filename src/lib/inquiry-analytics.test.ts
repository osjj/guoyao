import assert from "node:assert/strict";
import test from "node:test";
import { isTrackableAnalyticsLocation } from "./analytics-guard";
import { createInquiryAnalytics, inquiryAnalytics, type InquiryAnalyticsEvent, type InquiryAnalyticsParameters } from "./inquiry-analytics";

function recorder() {
  const events: { name: InquiryAnalyticsEvent; parameters: InquiryAnalyticsParameters }[] = [];
  const analytics = createInquiryAnalytics((name, parameters) => {
    events.push({ name, parameters });
    return true;
  });
  return { analytics, events };
}

const saved = { responseOk: true, result: { success: true }, submissionId: "saved-inquiry-1", sourcePath: "/case-studies/sephora-luxury-retail-fit-out" };

test("counts an acknowledged saved inquiry once, including an idempotent retry", () => {
  const { analytics, events } = recorder();
  assert.equal(analytics.trackSavedInquiry(saved), true);
  assert.equal(analytics.trackSavedInquiry(saved), false);
  assert.equal(events.length, 1);
  assert.deepEqual(events[0], { name: "generate_lead", parameters: { form_id: "project_inquiry", page_type: "project" } });
  assert.equal(analytics.trackSavedInquiry({ ...saved, submissionId: "saved-inquiry-2" }), true);
  assert.equal(events.length, 2);
});

test("does not count rejected acknowledgements and permits a later successful retry", () => {
  const { analytics, events } = recorder();
  for (const input of [
    { ...saved, responseOk: false },
    { ...saved, result: { success: false } },
    { ...saved, result: { success: "true" } },
    { ...saved, result: null },
    { ...saved, result: {} },
  ]) assert.equal(analytics.trackSavedInquiry(input), false);
  assert.equal(events.length, 0);
  assert.equal(analytics.trackSavedInquiry(saved), true);
  assert.equal(events.length, 1);
});

test("isolates sender failures and only deduplicates events that were queued", () => {
  let attempts = 0;
  const analytics = createInquiryAnalytics(() => {
    attempts += 1;
    if (attempts === 1) throw new Error("Analytics unavailable");
    return attempts > 2;
  });
  assert.equal(analytics.trackSavedInquiry(saved), false);
  assert.equal(analytics.trackSavedInquiry(saved), false);
  assert.equal(analytics.trackSavedInquiry(saved), true);
  assert.equal(analytics.trackSavedInquiry(saved), false);
  assert.equal(attempts, 3);
});

test("counts actual configured email and both WhatsApp destinations separately", () => {
  const { analytics, events } = recorder();
  for (const href of ["mailto:sales@guoyaometal.com", "https://wa.me/8618688757773", "https://wa.me/8618825913441"]) {
    assert.equal(analytics.trackContactClick({ href, sourcePath: "/", location: "floating_rail" }), true);
  }
  assert.deepEqual(events.map(({ name }) => name), ["contact_email", "contact_whatsapp", "contact_whatsapp"]);
  assert.deepEqual(events[0].parameters, { page_type: "home", contact_location: "floating_rail" });
});

test("ignores non-sales links and misleading contact hosts", () => {
  const { analytics, events } = recorder();
  for (const href of ["#", "/case-studies", "tel:+8618688757773", "mailto:customer@example.com", "https://wa.me/12345", "https://wa.me.evil.example/8618688757773", "http://wa.me/8618688757773", "javascript:alert(1)"]) {
    assert.equal(analytics.trackContactClick({ href, sourcePath: "/", location: "page_content" }), false);
  }
  assert.deepEqual(events, []);
});

test("emits only fixed categories even when source paths or contact queries contain personal data", () => {
  const { analytics, events } = recorder();
  analytics.trackSavedInquiry({ ...saved, sourcePath: "/blog/customer@example.com?email=private@example.com#name=Buyer", result: { success: true, email: "private@example.com", name: "Buyer", message: "Private inquiry" } });
  analytics.trackContactClick({ href: "mailto:sales@guoyaometal.com?body=Private%20inquiry", sourcePath: "/about?phone=123456", location: "inquiry_form" });
  assert.deepEqual(events, [
    { name: "generate_lead", parameters: { form_id: "project_inquiry", page_type: "article" } },
    { name: "contact_email", parameters: { page_type: "about", contact_location: "inquiry_form" } },
  ]);
  assert.doesNotMatch(JSON.stringify(events), /private|Buyer|123456|saved-inquiry|@|\?/);
});

test("classifies core pages and falls back to a fixed value for unknown paths", () => {
  const { analytics, events } = recorder();
  for (const sourcePath of ["/case-studies", "/blog", "/products/example", "/about", "/unknown/private-value"]) {
    analytics.trackContactClick({ href: "mailto:sales@guoyaometal.com", sourcePath, location: "footer" });
  }
  assert.deepEqual(events.map(({ parameters }) => parameters.page_type), ["projects", "blog", "product", "about", "other"]);
});

test("attributes leads and contacts to known capability pages", () => {
  const { analytics, events } = recorder();
  const slugs = ["storefront-facades", "curved-architectural-cladding", "custom-staircases-balustrades", "display-vitrines-hospitality-ffe"];
  for (const slug of slugs) {
    const sourcePath = `/capabilities/${slug}/?email=private@example.com`;
    analytics.trackSavedInquiry({ ...saved, submissionId: slug, sourcePath });
    analytics.trackContactClick({ href: "mailto:sales@guoyaometal.com", sourcePath, location: "footer" });
  }
  assert.deepEqual(events, slugs.flatMap((slug) => [
    { name: "generate_lead", parameters: { form_id: "project_inquiry", page_type: "capability", capability_slug: slug } },
    { name: "contact_email", parameters: { page_type: "capability", capability_slug: slug, contact_location: "footer" } },
  ]));
});

test("attributes commercial leads and contact clicks in all five languages without sending personal data", () => {
  const slugs = [
    "escalator-cladding-soffit-fabrication",
    "hotel-column-covers-elevator-portals",
    "custom-brass-reception-desks-bar-cladding",
  ];
  for (const prefix of ["", "/fr", "/es", "/ar", "/pt"]) {
    for (const slug of ["samples", ...slugs]) {
      const { analytics, events } = recorder();
      const path = slug === "samples" ? "/samples" : `/capabilities/${slug}`;
      const sourcePath = `${prefix}${path}/?email=private@example.com#name=Buyer`;
      const expected = slug === "samples"
        ? { page_type: "samples" }
        : { page_type: "capability", capability_slug: slug };

      analytics.trackSavedInquiry({ ...saved, sourcePath, result: { success: true, message: "Private project" } });
      analytics.trackContactClick({ sourcePath, href: "https://wa.me/8618825913441?text=Private%20project", location: "editorial_cta" });
      analytics.trackContactClick({ sourcePath, href: "mailto:sales@guoyaometal.com?body=Private%20project", location: "inquiry_form" });
      assert.deepEqual(events, [
        { name: "generate_lead", parameters: { form_id: "project_inquiry", ...expected } },
        { name: "contact_whatsapp", parameters: { ...expected, contact_location: "editorial_cta" } },
        { name: "contact_email", parameters: { ...expected, contact_location: "inquiry_form" } },
      ], sourcePath);
    }
  }
});

test("uses a fixed classification for the capability overview and unknown capability paths", () => {
  const { analytics, events } = recorder();
  for (const sourcePath of ["/capabilities", "/capabilities/customer@example.com"]) {
    analytics.trackContactClick({ href: "mailto:sales@guoyaometal.com", sourcePath, location: "footer" });
  }
  assert.deepEqual(events.map(({ parameters }) => parameters), [
    { page_type: "capabilities", contact_location: "footer" },
    { page_type: "other", contact_location: "footer" },
  ]);
});

test("production transport queues Google Arguments commands before the tag initializes", () => {
  const originalEnvironment = process.env.NODE_ENV;
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const browser: { location: { hostname: string; pathname: string }; dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void } = {
    location: { hostname: "www.guoyaometal.com", pathname: "/" },
  };
  try {
    Object.assign(process.env, { NODE_ENV: "production" });
    Object.defineProperty(globalThis, "window", { value: browser, configurable: true });
    assert.equal(inquiryAnalytics.trackContactClick({ href: "mailto:sales@guoyaometal.com", sourcePath: "/", location: "footer" }), true);
    assert.equal(browser.dataLayer?.length, 1);
    const command = browser.dataLayer![0] as IArguments;
    // The vendor distinguishes Arguments commands from legacy Array method calls.
    assert.equal(Object.prototype.toString.call(command), "[object Arguments]");
    assert.equal(command[0], "event");
    assert.equal(command[1], "contact_email");
    assert.deepEqual(command[2], { page_type: "home", contact_location: "footer", send_to: "G-0WRGEBX2MG" });
  } finally {
    if (originalEnvironment === undefined) Reflect.deleteProperty(process.env, "NODE_ENV");
    else Object.assign(process.env, { NODE_ENV: originalEnvironment });
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
});

test("analytics guard blocks localhost, 127.0.0.1, preview hosts and /admin paths even in production builds", () => {
  assert.equal(isTrackableAnalyticsLocation({ hostname: "www.guoyaometal.com", pathname: "/blog/escalator-cladding" }), true);
  assert.equal(isTrackableAnalyticsLocation({ hostname: "guoyaometal.com", pathname: "/" }), true);
  for (const location of [
    { hostname: "127.0.0.1", pathname: "/" },
    { hostname: "localhost", pathname: "/capabilities" },
    { hostname: "192.168.1.50", pathname: "/" },
    { hostname: "preview.guoyaometal.com", pathname: "/" },
    { hostname: "www.guoyaometal.com", pathname: "/admin" },
    { hostname: "www.guoyaometal.com", pathname: "/admin/blog" },
    { hostname: "www.guoyaometal.com", pathname: "/admin/inquiries" },
    { hostname: "www.guoyaometal.com", pathname: "/api/inquiries" },
  ]) {
    assert.equal(isTrackableAnalyticsLocation(location), false, `${location.hostname}${location.pathname}`);
  }

  const originalEnvironment = process.env.NODE_ENV;
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  try {
    Object.assign(process.env, { NODE_ENV: "production" });
    for (const location of [
      { hostname: "127.0.0.1", pathname: "/" },
      { hostname: "www.guoyaometal.com", pathname: "/admin/inquiries" },
    ]) {
      const browser: { location: { hostname: string; pathname: string }; dataLayer?: unknown[] } = { location };
      Object.defineProperty(globalThis, "window", { value: browser, configurable: true });
      assert.equal(inquiryAnalytics.trackContactClick({ href: "mailto:sales@guoyaometal.com", sourcePath: "/", location: "editorial_cta" }), false);
      assert.equal(browser.dataLayer, undefined);
    }
  } finally {
    if (originalEnvironment === undefined) Reflect.deleteProperty(process.env, "NODE_ENV");
    else Object.assign(process.env, { NODE_ENV: originalEnvironment });
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
});

test("development transport never creates a production analytics queue", () => {
  const originalEnvironment = process.env.NODE_ENV;
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const browser: { dataLayer?: unknown[] } = {};
  try {
    Object.assign(process.env, { NODE_ENV: "development" });
    Object.defineProperty(globalThis, "window", { value: browser, configurable: true });
    assert.equal(inquiryAnalytics.trackContactClick({ href: "mailto:sales@guoyaometal.com", sourcePath: "/", location: "footer" }), false);
    assert.equal(browser.dataLayer, undefined);
  } finally {
    if (originalEnvironment === undefined) Reflect.deleteProperty(process.env, "NODE_ENV");
    else Object.assign(process.env, { NODE_ENV: originalEnvironment });
    if (originalWindow) Object.defineProperty(globalThis, "window", originalWindow);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
