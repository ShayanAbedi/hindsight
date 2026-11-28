# Wait on the sync flag, pull transactions once

A newly connected brokerage can take minutes to deliver history (about 2.3 minutes at p90), and SnapTrade allows 10 requests per minute per account. Instead of polling transactions, the build checks `initial_sync_completed` on the accounts list every 10 seconds and pulls transactions once, when the flag flips or at a 60-second cap. Holdings slides play first so the wait is never a spinner, and a capped build is marked `history-pending` with a rebuild button.

## Consequences

If the flag turns out not to update live, the fallback is two transaction pulls at about 20 and 60 seconds.
