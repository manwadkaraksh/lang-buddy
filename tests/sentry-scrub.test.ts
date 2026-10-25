import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";
import { clip, scrubBreadcrumb, scrubEvent, stripQuery } from "@/lib/sentry/scrub";
import { sentryOptions } from "@/lib/sentry/options";

const event = (overrides: Record<string, unknown> = {}) => ({ type: undefined, ...overrides }) as unknown as ErrorEvent;

describe("what is removed from an error report", () => {
  it("keeps the request's method and address and drops everything else (body, cookies, headers, query string)", () => {
    const scrubbed = scrubEvent(
      event({
        request: {
          method: "POST",
          url: "https://app.example/auth/confirm?token_hash=SECRET&type=magiclink#x",
          data: { message: "my private sentence" },
          cookies: { "sb-token": "SECRET" },
          headers: { cookie: "SECRET", "user-agent": "x" },
          query_string: "token_hash=SECRET",
        },
      }),
    );
    expect(scrubbed.request).toEqual({ method: "POST", url: "https://app.example/auth/confirm" });
    expect(JSON.stringify(scrubbed)).not.toContain("SECRET");
    expect(JSON.stringify(scrubbed)).not.toContain("private sentence");
  });

  it("keeps only the account id of the user", () => {
    const scrubbed = scrubEvent(event({ user: { id: "abc-123", email: "a@b.c", username: "Akshata", ip_address: "1.2.3.4" } }));
    expect(scrubbed.user).toEqual({ id: "abc-123" });
    expect(scrubEvent(event({ user: { email: "a@b.c" } })).user).toBeUndefined();
  });

  it("cuts long messages and error texts, which could hold what a learner typed", () => {
    const long = "word ".repeat(100);
    const scrubbed = scrubEvent(event({ message: long, exception: { values: [{ type: "Error", value: long }] } }));
    expect(scrubbed.message!.length).toBeLessThanOrEqual(201);
    expect(scrubbed.exception!.values![0].value!.length).toBeLessThanOrEqual(201);
    expect(scrubbed.exception!.values![0].type).toBe("Error");
  });

  it("keeps only short plain values in extra data, and removes the server's host name", () => {
    const scrubbed = scrubEvent(
      event({ server_name: "build-host-42", extra: { code: "42P01", count: 3, ok: true, nested: { text: "private" }, list: ["private"], long: "x".repeat(500) } }),
    );
    expect(scrubbed.server_name).toBeUndefined();
    expect(Object.keys(scrubbed.extra!).sort()).toEqual(["code", "count", "long", "ok"]);
    expect((scrubbed.extra!.long as string).length).toBeLessThanOrEqual(201);
  });

  it("does not change the report it was given", () => {
    const original = event({ request: { url: "https://x/y?q=1", data: "d" }, user: { id: "1", email: "e" } });
    scrubEvent(original);
    expect(original.request).toEqual({ url: "https://x/y?q=1", data: "d" });
    expect(original.user).toEqual({ id: "1", email: "e" });
  });
});

describe("what is removed from the trail of events before an error", () => {
  it("drops console lines completely", () => {
    expect(scrubBreadcrumb({ category: "console", message: "anything at all" })).toBeNull();
  });

  it("keeps a click or a keystroke as a bare event, without the element's text", () => {
    const crumb = scrubBreadcrumb({ category: "ui.click", message: "button.send > span 'my secret text'", data: { target: "x" } }) as Breadcrumb;
    expect(crumb).toEqual({ category: "ui.click", type: undefined, timestamp: undefined });
  });

  it("keeps a request's method, status and address without its query string", () => {
    const crumb = scrubBreadcrumb({ category: "fetch", data: { method: "GET", status_code: 200, url: "/api/words/lookup?word=Geheimnis", request_body: "x" } }) as Breadcrumb;
    expect(crumb.data).toEqual({ method: "GET", status_code: 200, url: "/api/words/lookup" });
  });

  it("strips the query string from navigation, and cuts other messages short", () => {
    const nav = scrubBreadcrumb({ category: "navigation", data: { from: "/a?x=1", to: "/b#frag" } }) as Breadcrumb;
    expect(nav.data).toEqual({ from: "/a", to: "/b" });
    const other = scrubBreadcrumb({ category: "custom", message: "m".repeat(500), data: { secret: "x" } }) as Breadcrumb;
    expect(other.message!.length).toBeLessThanOrEqual(201);
    expect(other.data).toBeUndefined();
  });

  it("filters a whole report's trail", () => {
    const scrubbed = scrubEvent(event({ breadcrumbs: [{ category: "console", message: "x" }, { category: "navigation", data: { to: "/z?a=1" } }] }));
    expect(scrubbed.breadcrumbs).toHaveLength(1);
  });
});

describe("helpers and settings", () => {
  it("clips text and strips query strings", () => {
    expect(clip("abc", 5)).toBe("abc");
    expect(clip("abcdefgh", 5)).toBe("abcde…");
    expect(stripQuery("/a/b?c=d#e")).toBe("/a/b");
  });

  it("is off without a DSN, and collects no personal data, tracing or recordings when on", () => {
    const off = sentryOptions();
    expect(off.enabled).toBe(Boolean(process.env.NEXT_PUBLIC_SENTRY_DSN));
    expect(off.tracesSampleRate).toBe(0);
    expect(off.attachStacktrace).toBe(true);
    expect(off.dataCollection).toMatchObject({
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
      genAI: { inputs: false, outputs: false },
    });
    expect(off.replaysSessionSampleRate).toBeUndefined();
    expect(off.replaysOnErrorSampleRate).toBeUndefined();
  });

  it("does not report the expected resting of the tutor or the browser dropping a request", () => {
    const ignored = sentryOptions().ignoreErrors!;
    const matches = (text: string) => ignored.some((rule) => (typeof rule === "string" ? text.includes(rule) : rule.test(text)));
    expect(matches("Claude is resting (resting_month)")).toBe(true);
    expect(matches("TypeError: Failed to fetch")).toBe(true);
    expect(matches("Minified React error #441; visit https://react.dev/errors/441")).toBe(true);
    expect(matches("TypeError: Cannot read properties of undefined")).toBe(false);
  });
});
