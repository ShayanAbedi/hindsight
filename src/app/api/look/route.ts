import { NextResponse } from "next/server";
import { LOOK_COOKIE, LOOK_IDS, type LookId } from "@/lib/look";

/**
 * GET /api/look?set=<look>&to=<path>: remembers which look this browser is
 * trying, then goes back to `to` (a path on this site; anything else goes home).
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const set = url.searchParams.get("set");
  const to = url.searchParams.get("to") ?? "/";
  const path = to.startsWith("/") && !to.startsWith("//") && !to.includes("\\") ? to : "/";
  const response = NextResponse.redirect(new URL(path, url.origin), 303);
  if ((LOOK_IDS as readonly string[]).includes(set ?? "")) {
    response.cookies.set(LOOK_COOKIE, set as LookId, { path: "/", sameSite: "lax", maxAge: 60 * 60 * 24 * 30 });
  }
  return response;
}
