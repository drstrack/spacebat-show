import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
  gaMeasurementId,
  gaScriptSrc,
  gaTrackablePath,
  resetGoogleAnalyticsForTests,
  shouldLoadGoogleAnalytics,
  trackGoogleAnalyticsPageView,
} from "./google-analytics.ts";

type ScriptNode = { async: boolean; src: string };

const originalWindow = globalThis.window;
const originalDocument = globalThis.document;

function installBrowser(hostname: string, hrefPath = "/") {
  const scripts: ScriptNode[] = [];
  const dataLayer: unknown[] = [];
  const location = {
    hostname,
    origin: `https://${hostname}`,
    href: `https://${hostname}${hrefPath}`,
    pathname: hrefPath.split("?")[0] ?? hrefPath,
  };
  const documentMock = {
    title: "SpaceBat",
    head: {
      appendChild(node: ScriptNode) {
        scripts.push(node);
        return node;
      },
    },
    createElement() {
      return { async: false, src: "" };
    },
    querySelector(selector: string) {
      const match = /script\[src="([^"]+)"\]/.exec(selector);
      if (!match) return null;
      return scripts.find((script) => script.src === match[1]) ?? null;
    },
  };

  Object.defineProperty(globalThis, "window", {
    configurable: true,
    writable: true,
    value: {
      location,
      dataLayer,
    },
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    writable: true,
    value: documentMock,
  });

  return { scripts, dataLayer, location };
}

function dataLayerArgs(entry: unknown): unknown[] {
  assert.equal(Array.isArray(entry), false);
  assert.equal(Object.prototype.toString.call(entry), "[object Arguments]");
  return Array.from(entry as ArrayLike<unknown>);
}

function pageViews(dataLayer: unknown[]): unknown[][] {
  return dataLayer.map(dataLayerArgs).filter((entry) => {
    return entry[0] === "event" && entry[1] === "page_view";
  });
}

afterEach(() => {
  resetGoogleAnalyticsForTests();
  if (originalWindow === undefined) {
    Reflect.deleteProperty(globalThis, "window");
  } else {
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      writable: true,
      value: originalWindow,
    });
  }
  if (originalDocument === undefined) {
    Reflect.deleteProperty(globalThis, "document");
  } else {
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      writable: true,
      value: originalDocument,
    });
  }
});

describe("google analytics hostname guard", () => {
  it("loads only on www.spacebatshow.net", () => {
    Reflect.deleteProperty(globalThis, "window");
    assert.equal(shouldLoadGoogleAnalytics(), false);

    installBrowser("localhost");
    assert.equal(shouldLoadGoogleAnalytics(), false);

    installBrowser("spacebatshow.net");
    assert.equal(shouldLoadGoogleAnalytics(), false);

    installBrowser("spacebat-show-git-preview.vercel.app");
    assert.equal(shouldLoadGoogleAnalytics(), false);

    installBrowser("www.spacebatshow.net");
    assert.equal(shouldLoadGoogleAnalytics(), true);
    assert.equal(gaMeasurementId(), "G-MHVXJPBY2B");
    assert.equal(gaScriptSrc(), "https://www.googletagmanager.com/gtag/js?id=G-MHVXJPBY2B");
  });

  it("does not send page views off the production host", () => {
    const preview = installBrowser("spacebat-show-git-preview.vercel.app");
    assert.equal(trackGoogleAnalyticsPageView("/podcast"), false);
    assert.equal(preview.scripts.length, 0);
    assert.equal(pageViews(preview.dataLayer).length, 0);
  });
});

describe("google analytics path filtering", () => {
  it("skips admin and private paths", () => {
    assert.equal(gaTrackablePath("/admin"), null);
    assert.equal(gaTrackablePath("/admin/analytics"), null);
    assert.equal(gaTrackablePath("/admin/analytics?range=7d"), null);
    assert.equal(gaTrackablePath("/api/analytics"), null);
    assert.equal(gaTrackablePath("/podcast"), "/podcast");
  });

  it("strips query strings and hashes before tracking", () => {
    assert.equal(gaTrackablePath("/podcast?utm_source=newsletter"), "/podcast");
    assert.equal(gaTrackablePath("/story#origin"), "/story");
    assert.equal(gaTrackablePath("/merch?ref=nav#shop"), "/merch");
  });

  it("does not emit a page view for admin paths on the production host", () => {
    const browser = installBrowser("www.spacebatshow.net", "/admin/analytics");
    assert.equal(trackGoogleAnalyticsPageView("/admin/analytics?range=30d"), false);
    assert.equal(pageViews(browser.dataLayer).length, 0);
  });
});

describe("google analytics page views", () => {
  it("configures gtag without an automatic page view and emits once per path", () => {
    const browser = installBrowser("www.spacebatshow.net", "/podcast?utm_source=x");

    assert.equal(trackGoogleAnalyticsPageView("/podcast?utm_source=x"), true);
    assert.equal(browser.scripts.length, 1);
    assert.equal(browser.scripts[0]?.src, "https://www.googletagmanager.com/gtag/js?id=G-MHVXJPBY2B");
    assert.equal(browser.scripts[0]?.async, true);

    for (const entry of browser.dataLayer) {
      dataLayerArgs(entry);
    }

    const config = browser.dataLayer
      .map(dataLayerArgs)
      .find((entry) => entry[0] === "config");
    assert.deepEqual(config, [
      "config",
      "G-MHVXJPBY2B",
      { send_page_view: false },
    ]);

    const firstViews = pageViews(browser.dataLayer);
    assert.equal(firstViews.length, 1);
    assert.deepEqual(firstViews[0], [
      "event",
      "page_view",
      {
        page_path: "/podcast",
        page_location: "https://www.spacebatshow.net/podcast?utm_source=x",
        page_title: "SpaceBat",
      },
    ]);

    assert.equal(trackGoogleAnalyticsPageView("/podcast?utm_source=x"), false);
    assert.equal(pageViews(browser.dataLayer).length, 1);

    assert.equal(trackGoogleAnalyticsPageView("/story"), true);
    assert.equal(pageViews(browser.dataLayer).length, 2);
    assert.equal((pageViews(browser.dataLayer)[1]?.[2] as { page_path: string }).page_path, "/story");
  });
});
