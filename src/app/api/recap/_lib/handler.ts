import { cookies } from "next/headers";
import { trackServer } from "@/lib/analytics/server";
import { COOKIES, type RecapResponse } from "@/lib/contracts";
import { generateRoast } from "@/lib/roast";
import { clearSession, readSessionData, writeSessionData } from "@/lib/session";
import { computeRecap } from "@/lib/stats";
import { getRankStore, getStore } from "@/lib/store";
import { snapTradeForSession } from "@/lib/snaptrade/forSession";
import { advanceBuild, resetBuild, type BuildStep } from "./build";
import { parseQuizCookie } from "./quiz";

/**
 * One build step at a time per session in this process: a second tab or an
 * overlapping poll shares the running step (and its token refresh) instead
 * of starting another.
 */
const running = new Map<string, Promise<BuildStep>>();

export async function handleRecap(opts: { rebuild: boolean }): Promise<Response> {
  const session = await readSessionData();
  if (!session) return respond({ state: "unauthenticated" });

  const jar = await cookies();
  const quiz = parseQuizCookie(jar.get(COOKIES.quiz)?.value);

  const previous = running.get(session.sid);
  let result: BuildStep;
  if (previous && !opts.rebuild) {
    result = await previous;
  } else {
    if (previous) await previous.catch(() => undefined);
    const start = opts.rebuild ? resetBuild(session) : session;
    const { api, tokens } = snapTradeForSession(start);
    const promise = advanceBuild(start, {
      api,
      store: getStore(),
      ranks: getRankStore(),
      computeRecap,
      generateRoast,
      track: trackServer,
      quiz,
      now: Date.now,
      info: (message) => console.info(message),
    })
      .then((step) => ({ ...step, session: step.session && { ...step.session, tokens: tokens.tokens } }))
      .finally(() => running.delete(session.sid));
    running.set(session.sid, promise);
    result = await promise;
  }

  if (result.session) await writeSessionData(result.session);
  else await clearSession();
  return respond(result.response);
}

function respond(body: RecapResponse): Response {
  return Response.json(body, {
    status: body.state === "error" ? 502 : 200,
    headers: { "cache-control": "no-store" },
  });
}
