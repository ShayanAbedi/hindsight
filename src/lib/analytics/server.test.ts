import { afterEach, describe, expect, it, vi } from "vitest";

describe("trackServer", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("is a silent no-op without a key", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "");
    const { trackServer } = await import("./server");
    await expect(trackServer("oauth_success", { accounts: 2 })).resolves.toBeUndefined();
  });

  it("never throws when sending fails outside a request", async () => {
    vi.stubEnv("NEXT_PUBLIC_POSTHOG_KEY", "phc_test");
    vi.doMock("posthog-node", () => ({
      PostHog: class {
        captureImmediate() {
          return Promise.reject(new Error("network down"));
        }
      },
    }));
    const { trackServer } = await import("./server");
    await expect(trackServer("shared")).resolves.toBeUndefined();
    vi.doUnmock("posthog-node");
  });
});
