# Wait on the sync flag, pull transactions once

A newly connected brokerage can take minutes to deliver history (about 2.3 minutes at p90), and SnapTrade allows 10 requests per minute per account. Instead of polling transactions, the build checks `initial_sync_completed` on the accounts list every 10 seconds and pulls transactions once, when the flag flips or at a 60-second cap. Holdings slides play first so the wait is never a spinner, and a capped build is marked `history-pending` with a rebuild button.

## Consequences

If the flag turns out not to update live, the fallback is two transaction pulls at about 20 and 60 seconds.

## Amended 2026-12-02: wait only when every account is silent

The first real person had seven accounts: six synced with trades, and one that SnapTrade reported as never having synced history, with no transactions. That one account held every build for the full 60 seconds, marked the recap `history-pending`, removed the sections that need complete history, and did the same on every rebuild. The sync fields are also optional in SnapTrade's API ("an institution may not report sync status for every data type") and the accounts list is cached daily, so a flag that is absent or stale cannot be waited on.

The build now pulls transactions up front and waits only when every real account is silent (first sync never finished, no transactions): the case of a brokerage connected moments ago. A silent account beside accounts that have delivered is left out and named in the end notes, but is not treated as missing history. We chose this over the stricter reading (its trades are unknown, so every claim about absence is off) because an account that never syncs is common enough to degrade most multi-account recaps, and the end note says plainly that its trades are not included. A rebuild after a finished build never waits. The wait checks flags only, so it costs one request per check; the up-front pull adds one transactions request per account, well inside 10 requests per minute.
