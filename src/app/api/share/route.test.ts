import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ShareResponse } from "@/lib/contracts";
import { SAMPLE_HOLDER } from "@/lib/contracts/fixtures";
import { getStore } from "@/lib/store";
import { cardVersion, IMMUTABLE, REVALIDATE } from "@/lib/share/urls";

const session = vi.hoisted(() => ({ current: { id: "dev-session" } as { id: string } | null }));
const tracked = vi.hoisted(() => [] as unknown[][]);

vi.mock("@/lib/session", () => ({ getSession: async () => session.current }));
vi.mock("@/lib/look/server", () => ({ getLook: async () => "floor" }));
vi.mock("@/lib/analytics/server", () => ({
  trackServer: async (...args: unknown[]) => {
    tracked.push(args);
  },
}));

const { POST } = await import("./route");
const { GET: image } = await import("./[id]/image/route");
const { GET: preview } = await import("./preview/route");

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/share", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

function getImage(id: string, query: string) {
  return image(new Request(`http://localhost/api/share/${id}/image?${query}`), { params: Promise.resolve({ id }) });
}

let n = 0;
beforeEach(() => {
  session.current = { id: `session-${++n}` };
  tracked.length = 0;
});

describe("POST /api/share", () => {
  it("needs a session", async () => {
    session.current = null;
    expect((await post({ showDollars: false })).status).toBe(401);
  });

  it("rejects a malformed request", async () => {
    expect((await post({ showDollars: "yes" })).status).toBe(400);
    expect((await post("{not json")).status).toBe(400);
  });

  it("creates the card from the stored summary and returns its public link", async () => {
    await getStore().putSummary(session.current!.id, SAMPLE_HOLDER);
    const response = await post({ showDollars: false });
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const body = (await response.json()) as ShareResponse;
    expect(body.card.archetype.id).toBe("diamond-hands");
    expect(body.card.dollars).toBeNull();
    expect(body.url).toBe(`http://localhost:3000/s/${body.card.id}`);
    expect(await getStore().getShareCard(body.card.id)).toEqual(body.card);
  });

  it("updates the same card when dollars are toggled, and records shared once", async () => {
    const first = (await (await post({ showDollars: false })).json()) as ShareResponse;
    const second = (await (await post({ showDollars: true })).json()) as ShareResponse;
    expect(second.card.id).toBe(first.card.id);
    expect(second.url).toBe(first.url);
    expect(second.card.dollars).not.toBeNull();
    expect(tracked).toEqual([["shared", { mode: "trades", archetype: "knife-catcher", showDollars: false }]]);
  });

  it("falls back to the sample trader outside production when nothing is stored", async () => {
    const body = (await (await post({ showDollars: false })).json()) as ShareResponse;
    expect(body.card.archetype.id).toBe("knife-catcher");
  });
});

describe("GET /api/share/[id]/image", () => {
  it("draws the stored card and caches the current version for a year", async () => {
    const { card } = (await (await post({ showDollars: false })).json()) as ShareResponse;
    const response = await getImage(card.id, `size=og&v=${cardVersion(card)}`);
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("cache-control")).toBe(IMMUTABLE);
  });

  it("caches an unversioned or outdated request only briefly", async () => {
    const { card } = (await (await post({ showDollars: false })).json()) as ShareResponse;
    expect((await getImage(card.id, "size=story")).headers.get("cache-control")).toBe(REVALIDATE);
    expect((await getImage(card.id, "size=story&v=0-old")).headers.get("cache-control")).toBe(REVALIDATE);
  });

  it("rejects an unknown size and a missing card", async () => {
    const { card } = (await (await post({ showDollars: false })).json()) as ShareResponse;
    expect((await getImage(card.id, "size=banner")).status).toBe(400);
    expect((await getImage("nosuchcard1", "size=og")).status).toBe(404);
    expect((await getImage("../../etc", "size=og")).status).toBe(404);
  });
});

describe("GET /api/share/preview", () => {
  it("draws the session's card without storing one", async () => {
    const response = await preview(new Request("http://localhost/api/share/preview?size=square&dollars=1"));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    expect(await getStore().getShareCardForSession(session.current!.id)).toBeNull();
  });

  it("draws a demo persona with no session at all", async () => {
    session.current = null;
    const response = await preview(new Request("http://localhost/api/share/preview?size=story&dollars=0&demo=holder"));
    expect(response.status).toBe(200);
    // The demo card is drawn in the look the browser is trying, so it is cached per browser.
    expect(response.headers.get("cache-control")).toMatch(/^private/);
    expect(response.headers.get("vary")).toBe("Cookie");
  });

  it("needs a session outside demo mode, and a known size and persona", async () => {
    expect((await preview(new Request("http://localhost/api/share/preview?size=wide"))).status).toBe(400);
    expect((await preview(new Request("http://localhost/api/share/preview?size=og&demo=someone"))).status).toBe(400);
    session.current = null;
    expect((await preview(new Request("http://localhost/api/share/preview?size=og"))).status).toBe(401);
  });
});
