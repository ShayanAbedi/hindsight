import { describe, expect, it } from "vitest";
import { androidIntentUrl, detectInAppBrowser, handoffUrl, openStepHref } from "./inAppBrowser";

const UA = {
  instagramIos:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22B83 Instagram 357.0.0.25.101 (iPhone15,2; iOS 18_1; en_US; en; scale=3.00; 1179x2556; 667408135)",
  instagramAndroid:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8 Build/AP2A.240805.005; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/128.0.6613.127 Mobile Safari/537.36 Instagram 346.0.0.40.109 Android (34/14; 420dpi; 1080x2205; Google/google; Pixel 8; shiba; shiba; en_US; 634108168)",
  tiktokIos:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 musical_ly_35.1.0 JsSdk/2.0 NetType/WIFI Channel/App Store ByteLocale/en Region/US ByteFullLocale/en isDarkMode/1 WKWebView/1 BytedanceWebview/d8a21c6",
  tiktokAndroid:
    "Mozilla/5.0 (Linux; Android 13; SM-S918B Build/TP1A.220624.014; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/127.0.6533.103 Mobile Safari/537.36 trill_350203 JsSdk/1.0 NetType/WIFI Channel/googleplay AppName/trill app_version/35.2.3 ByteLocale/en ByteFullLocale/en Region/US BytedanceWebview/d8a21c6",
  facebookIos:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22A3354 [FBAN/FBIOS;FBAV/482.0.0.40.108;FBBV/650000000;FBDV/iPhone16,1;FBMD/iPhone;FBSN/iOS;FBSV/18.0;FBSS/3;FBID/phone;FBLC/en_US;FBOP/5;FBRV/0]",
  facebookAndroid:
    "Mozilla/5.0 (Linux; Android 14; SM-A546B Build/UP1A.231005.007; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/128.0.6613.88 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/480.0.0.49.79;]",
  safariIos:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1",
  chromeAndroid:
    "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36",
  chromeIos:
    "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0.6723.90 Mobile/15E148 Safari/604.1",
  desktopChrome:
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36",
};

describe("detectInAppBrowser", () => {
  it.each([
    ["instagramIos", "instagram", "ios"],
    ["instagramAndroid", "instagram", "android"],
    ["tiktokIos", "tiktok", "ios"],
    ["tiktokAndroid", "tiktok", "android"],
    ["facebookIos", "facebook", "ios"],
    ["facebookAndroid", "facebook", "android"],
  ] as const)("detects %s", (key, app, os) => {
    expect(detectInAppBrowser(UA[key])).toEqual({ app, os });
  });

  it.each([
    ["safariIos", "ios"],
    ["chromeAndroid", "android"],
    ["chromeIos", "ios"],
    ["desktopChrome", "other"],
  ] as const)("treats %s as a real browser", (key, os) => {
    expect(detectInAppBrowser(UA[key])).toEqual({ app: null, os });
  });

  it("handles a missing user agent", () => {
    expect(detectInAppBrowser(undefined)).toEqual({ app: null, os: "other" });
  });
});

describe("handoff URLs", () => {
  it("carries ref to the /open step", () => {
    expect(openStepHref("tiktok")).toBe("/open?ref=tiktok");
    expect(openStepHref(null)).toBe("/open");
  });

  it("lands on the connect button with the channel", () => {
    expect(handoffUrl("https://example.com", "ig")).toBe("https://example.com/?ref=ig&from=inapp#connect");
  });

  it("carries a challenge through the step and lands back on the challenge page", () => {
    expect(openStepHref("ig", "9b91b2768d23")).toBe("/open?ref=ig&vs=9b91b2768d23");
    expect(openStepHref(null, "9b91b2768d23")).toBe("/open?vs=9b91b2768d23");
    expect(handoffUrl("https://example.com", "ig", "9b91b2768d23")).toBe("https://example.com/vs/9b91b2768d23?ref=ig&from=inapp");
  });

  it("drops a challenger id that is not a card id", () => {
    expect(openStepHref("ig", "../admin")).toBe("/open?ref=ig");
    expect(handoffUrl("https://example.com", null, "a b")).toBe("https://example.com/?from=inapp#connect");
  });

  it("builds an Android intent with a fallback", () => {
    const intent = androidIntentUrl("https://example.com/?ref=ig&from=inapp#connect");
    expect(intent).toMatch(/^intent:\/\/example\.com\/\?ref=ig&from=inapp#Intent;scheme=https;/);
    expect(intent).toContain("S.browser_fallback_url=https%3A%2F%2Fexample.com");
    expect(intent.endsWith(";end")).toBe(true);
  });
});
