import { cookies } from "next/headers";
import { after } from "next/server";
import { PostHog } from "posthog-node";
import { COOKIES, type EventProps, type FunnelEvent } from "@/lib/contracts";
import { DIRECT_REF, normalizeRef } from "./ref";

const SEND_TIMEOUT_MS = 2000;

let client: PostHog | null | undefined;

function getClient(): PostHog | null {
  if (client !== undefined) return client;
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
  client = key
    ? new PostHog(key, {
        host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://us.i.posthog.com",
        flushAt: 1,
        flushInterval: 0,
      })
    : null;
  return client;
}

async function readRef(): Promise<string> {
  try {
    return normalizeRef((await cookies()).get(COOKIES.ref)?.value) ?? DIRECT_REF;
  } catch {
    // Called outside a request (tests, scripts).
    return DIRECT_REF;
  }
}

/**
 * SEAM (owned by the growth area). Records a funnel event from the server,
 * attaching the session's `ref`. Never throws and never blocks a response on failure.
 *
 * Events carry no distinct id: PostHog assigns a generated one without a
 * person profile, which keeps server events as anonymous as the cookieless
 * browser events. Funnels are counted per `ref`. Sending happens after the
 * response via `after()`, with a 2-second cap.
 */
export async function trackServer(event: FunnelEvent, props?: EventProps): Promise<void> {
  try {
    const posthog = getClient();
    if (!posthog) return;
    const ref = await readRef();
    const send = async () => {
      try {
        await Promise.race([
          posthog.captureImmediate({
            event,
            properties: { ...props, ref, $process_person_profile: false },
          }),
          new Promise((resolve) => setTimeout(resolve, SEND_TIMEOUT_MS)),
        ]);
      } catch {
        // Dropped event; never surfaced.
      }
    };
    try {
      after(send);
    } catch {
      void send();
    }
  } catch {
    // Analytics never breaks a response.
  }
}
