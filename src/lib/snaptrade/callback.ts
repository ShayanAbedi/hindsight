import { safeEqual } from "./pkce";

export type CallbackDecision =
  | { kind: "cancelled"; reason: string }
  | { kind: "failed"; reason: string }
  | { kind: "exchange"; code: string; codeVerifier: string };

/**
 * What the OAuth callback should do with the query it received and the
 * pending attempt from the `pr_oauth` cookie. Pure, so it is tested directly.
 */
export function decideCallback(
  params: URLSearchParams,
  pending: { state: string; verifier: string } | null,
  issuer: string,
): CallbackDecision {
  const error = params.get("error");
  if (error) {
    return error === "access_denied"
      ? { kind: "cancelled", reason: error }
      : { kind: "failed", reason: `authorization error: ${error}` };
  }
  if (!pending) return { kind: "failed", reason: "no pending attempt (expired or already used)" };

  const state = params.get("state");
  if (!state || !safeEqual(state, pending.state)) return { kind: "failed", reason: "state mismatch" };

  // RFC 9207: SnapTrade advertises `iss` on the response; when present it must be our issuer.
  const iss = params.get("iss");
  if (iss && iss.replace(/\/$/, "") !== issuer) return { kind: "failed", reason: "issuer mismatch" };

  const code = params.get("code");
  if (!code) return { kind: "failed", reason: "no code" };
  return { kind: "exchange", code, codeVerifier: pending.verifier };
}
