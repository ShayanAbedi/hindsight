# No user records; the server stores aggregates only

Strangers are asked to connect a real brokerage account to an unknown app, so the less we hold the better. There is no user table: SnapTrade tokens live only in the encrypted session cookie, and the server keeps just a Recap Summary (aggregates, 7-day expiry) and the Share Card. We store the summary rather than recomputing because SnapTrade limits each account to 10 requests per minute, and we store it server-side rather than in the browser so a Share Card cannot be forged from edited numbers.

## Consequences

A person who clears cookies or switches browser has to connect again. Nothing can be emailed or resumed across devices.
