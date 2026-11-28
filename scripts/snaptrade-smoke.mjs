#!/usr/bin/env node
/**
 * SnapTrade smoke test with your own account. Measures the open facts in
 * docs/spec.md ("Open facts to measure with a real account"):
 *   1. access token lifetime (`expires_in`)
 *   2. whether the sync flag on /accounts/all updates live
 *   3. whether the bearer token alone works on /transactions (no userId/userSecret)
 *   4. what a 403 on history looks like
 * and checks refresh-token rotation and revocation on the way.
 *
 * Run it with the dev server stopped (it listens on the redirect URI's port):
 *   node --env-file=.env.local scripts/snaptrade-smoke.mjs [--watch 180] [--keep]
 *
 * Needs SNAPTRADE_CLIENT_ID, SNAPTRADE_CLIENT_SECRET, and optionally
 * SNAPTRADE_ISSUER and APP_URL (redirect URI is $APP_URL/api/auth/callback and
 * must be registered on the OAuth app). Prints no tokens, account names,
 * numbers or institution; only counts, flags, status codes and error shapes.
 * --watch N  poll the sync flag every 10 s for N seconds (default 180)
 * --keep     skip revoking the grant at the end
 */
import { createHash, randomBytes } from "node:crypto";
import { createServer } from "node:http";

const args = process.argv.slice(2);
const watchSeconds = args.includes("--watch") ? Number(args[args.indexOf("--watch") + 1]) || 180 : 180;
const keep = args.includes("--keep");

const issuer = (process.env.SNAPTRADE_ISSUER || "https://api.snaptrade.com").replace(/\/$/, "");
const apiBase = (process.env.SNAPTRADE_API_BASE || issuer).replace(/\/$/, "");
const clientId = process.env.SNAPTRADE_CLIENT_ID;
const clientSecret = process.env.SNAPTRADE_CLIENT_SECRET;
const appUrl = (process.env.APP_URL || "http://localhost:3000").replace(/\/$/, "");
const redirectUri = `${appUrl}/api/auth/callback`;
if (!clientId || !clientSecret) {
  console.error("Set SNAPTRADE_CLIENT_ID and SNAPTRADE_CLIENT_SECRET (e.g. --env-file=.env.local).");
  process.exit(1);
}

const b64url = (buf) => Buffer.from(buf).toString("base64url");
const enc = (s) => encodeURIComponent(s).replace(/%20/g, "+");
const basic = `Basic ${Buffer.from(`${enc(clientId)}:${enc(clientSecret)}`).toString("base64")}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const t0 = Date.now();
const stamp = () => `[+${((Date.now() - t0) / 1000).toFixed(0)}s]`;
const results = {};

async function tokenRequest(endpoint, form) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: { authorization: basic, "content-type": "application/x-www-form-urlencoded", accept: "application/json" },
    body: new URLSearchParams(form),
  });
  const text = await res.text();
  let body = {};
  try {
    body = JSON.parse(text);
  } catch {
    body = { raw: text.slice(0, 200) };
  }
  return { status: res.status, body };
}

/** Token response with secrets replaced by their presence and length. */
const describeTokens = (body) =>
  Object.fromEntries(
    Object.entries(body).map(([k, v]) =>
      /token/.test(k) && typeof v === "string" ? [k, `<${v.length} chars>`] : [k, v],
    ),
  );

const rateHeaders = (res) =>
  Object.fromEntries([...res.headers].filter(([k]) => /ratelimit|retry-after/i.test(k)));

async function api(path, token, query = {}) {
  const url = new URL(apiBase + path);
  for (const [k, v] of Object.entries(query)) url.searchParams.set(k, String(v));
  const res = await fetch(url, { headers: { authorization: `Bearer ${token}`, accept: "application/json" } });
  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  return { status: res.status, body, rate: rateHeaders(res) };
}

// 1. Discovery
const meta = await (await fetch(`${issuer}/.well-known/oauth-authorization-server`)).json();
console.log(stamp(), "discovery:", {
  authorization_endpoint: meta.authorization_endpoint,
  token_endpoint: meta.token_endpoint,
  revocation_endpoint: meta.revocation_endpoint,
  iss_parameter: meta.authorization_response_iss_parameter_supported,
});

// 2. Authorize
const verifier = b64url(randomBytes(32));
const challenge = createHash("sha256").update(verifier).digest("base64url");
const state = b64url(randomBytes(24));
const authorize = new URL(meta.authorization_endpoint);
for (const [k, v] of Object.entries({
  response_type: "code",
  client_id: clientId,
  redirect_uri: redirectUri,
  scope: "read",
  state,
  code_challenge: challenge,
  code_challenge_method: "S256",
})) authorize.searchParams.set(k, v);

const redirect = new URL(redirectUri);
const callback = await new Promise((resolve, reject) => {
  const server = createServer((req, res) => {
    const url = new URL(req.url, redirectUri);
    if (url.pathname !== redirect.pathname) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "content-type": "text/plain" }).end("Done. You can close this tab and return to the terminal.");
    server.close();
    resolve(url.searchParams);
  });
  server.on("error", reject);
  server.listen(Number(redirect.port || 80), redirect.hostname === "localhost" ? "127.0.0.1" : redirect.hostname, () => {
    console.log(`\nOpen this URL in your browser and approve read access:\n\n${authorize}\n`);
  });
});

if (callback.get("error")) {
  console.log(stamp(), "authorization returned error:", callback.get("error"), callback.get("error_description") ?? "");
  process.exit(1);
}
if (callback.get("state") !== state) {
  console.error("state mismatch; aborting");
  process.exit(1);
}
console.log(stamp(), "callback params:", [...callback.keys()]);

// 3. Exchange
const exchanged = await tokenRequest(meta.token_endpoint, {
  grant_type: "authorization_code",
  code: callback.get("code"),
  redirect_uri: redirectUri,
  code_verifier: verifier,
});
console.log(stamp(), "token exchange:", exchanged.status, describeTokens(exchanged.body));
if (exchanged.status !== 200) process.exit(1);
let { access_token: accessToken, refresh_token: refreshToken } = exchanged.body;
results.accessTokenLifetimeSeconds = exchanged.body.expires_in ?? "(no expires_in)";

// 4. Accounts
const accounts = await api("/accounts/all", accessToken);
const list = Array.isArray(accounts.body) ? accounts.body : (accounts.body?.results ?? []);
console.log(stamp(), "/accounts/all:", accounts.status, "rate headers:", accounts.rate);
const summarize = (a) => ({
  id: `${String(a.id).slice(0, 8)}…`,
  kind: a.kind,
  status: a.status,
  is_paper: a.is_paper,
  sync_transactions: a.sync_status?.transactions,
});
console.table(list.map(summarize));

// 5. Positions and transactions per real investment account (bearer only, no userId/userSecret)
const real = list.filter((a) => (a.kind ?? "investment") === "investment" && a.is_paper !== true);
const yesterday = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
for (const a of real) {
  const pos = await api(`/accounts/${a.id}/positions/all`, accessToken);
  const kinds = {};
  for (const p of pos.body?.results ?? []) kinds[p.instrument?.kind] = (kinds[p.instrument?.kind] ?? 0) + 1;
  console.log(stamp(), `positions ${String(a.id).slice(0, 8)}…:`, pos.status, kinds, pos.rate);

  const tx = await api(`/accounts/${a.id}/transactions`, accessToken, {
    startDate: "2026-01-01",
    endDate: yesterday,
    type: "BUY,SELL,BUY_TO_OPEN,BUY_TO_CLOSE,SELL_TO_OPEN,SELL_TO_CLOSE,DIVIDEND,SUBSTITUTE_DIVIDEND,STOCK_DIVIDEND,REI,FEE",
    limit: 1000,
    offset: 0,
  });
  results.bearerWorksOnTransactions ??= tx.status === 200;
  if (tx.status === 200) {
    const types = {};
    for (const t of tx.body?.data ?? []) types[t.type] = (types[t.type] ?? 0) + 1;
    const sample = tx.body?.data?.[0];
    console.log(stamp(), `transactions ${String(a.id).slice(0, 8)}…: 200`, {
      pagination: tx.body?.pagination,
      types,
      sampleShape: sample && {
        keys: Object.keys(sample),
        date: sample.date,
        instrument_kind: sample.instrument?.kind,
        priced_in: sample.priced_in,
        decimal_types: { amount: typeof sample.amount, units: typeof sample.units, fee: typeof sample.fee },
      },
    }, tx.rate);
  } else {
    console.log(stamp(), `transactions ${String(a.id).slice(0, 8)}…: ${tx.status}`, { body: tx.body }, tx.rate);
    if (tx.status === 403) results.historyForbiddenShape = { status: 403, body: tx.body };
  }
}

// 6. Does the sync flag update live?
const unsynced = () => list.filter((a) => a.sync_status?.transactions?.initial_sync_completed === false).map((a) => a.id);
const waiting = new Set(unsynced());
if (waiting.size === 0) {
  results.syncFlagUpdatesLive = "not observed (every account was already synced; connect a new brokerage and rerun)";
} else {
  console.log(stamp(), `watching ${waiting.size} unsynced account(s) for ${watchSeconds}s`);
  const deadline = Date.now() + watchSeconds * 1000;
  while (waiting.size > 0 && Date.now() < deadline) {
    await sleep(10_000);
    const again = await api("/accounts/all", accessToken);
    for (const a of again.body?.results ?? []) {
      if (waiting.has(a.id) && a.sync_status?.transactions?.initial_sync_completed === true) {
        waiting.delete(a.id);
        console.log(stamp(), `${String(a.id).slice(0, 8)}… flipped to initial_sync_completed=true`);
      }
    }
  }
  results.syncFlagUpdatesLive = waiting.size === 0 ? `yes (all flipped within ${((Date.now() - t0) / 1000).toFixed(0)}s of start)` : `not within ${watchSeconds}s`;
}

// 7. Refresh rotation
const refreshed = await tokenRequest(meta.token_endpoint, { grant_type: "refresh_token", refresh_token: refreshToken });
console.log(stamp(), "refresh:", refreshed.status, describeTokens(refreshed.body));
if (refreshed.status === 200) {
  const replay = await tokenRequest(meta.token_endpoint, { grant_type: "refresh_token", refresh_token: refreshToken });
  results.refreshRotates = refreshed.body.refresh_token && refreshed.body.refresh_token !== refreshToken;
  results.spentRefreshTokenRejectedWith = `${replay.status} ${replay.body.error ?? ""}`;
  accessToken = refreshed.body.access_token;
  refreshToken = refreshed.body.refresh_token ?? refreshToken;
  results.refreshedAccessTokenLifetimeSeconds = refreshed.body.expires_in;
  // If the replay was accepted, the newest pair came from it.
  if (replay.status === 200) refreshToken = replay.body.refresh_token ?? refreshToken;
}

// 8. Revoke
if (!keep) {
  const revoked = await tokenRequest(meta.revocation_endpoint ?? `${issuer}/oauth/revoke_token/`, {
    token: refreshToken,
    token_type_hint: "refresh_token",
  });
  const after = await api("/accounts/all", accessToken);
  results.revocation = `${revoked.status}; access token afterwards -> ${after.status}`;
}

console.log("\n=== Results ===");
console.log(JSON.stringify(results, null, 2));
