import { cookies } from "next/headers";
import { LOOK_COOKIE, parseLook, type LookId } from "./index";

/** The look this browser is trying. Reads a cookie, so the caller renders per request. */
export async function getLook(): Promise<LookId> {
  const jar = await cookies();
  return parseLook(jar.get(LOOK_COOKIE)?.value);
}
