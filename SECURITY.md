# Security notes

**What the signed QR proves:** the data was produced by a holder of a private key whose public key is listed in `keys.json`, and was not edited. It does not prove the person holding the card is the employee (compare the photo) and it does not know about lost cards; use **Revoke** for that.

| Asset | Where it lives | Rule |
|---|---|---|
| Signing private key | Browser localStorage of the issuing device | Back it up (Security tab), never share it. Anyone with it can issue cards |
| Public keys | `keys.json` in the repo | Only add keys you control. Remove a key to invalidate all its cards |
| `ADMIN_TOKEN` | Cloudflare Worker secret + Studio localStorage | Long random value, not in the repo. Rotate by changing the secret |
| Provider API keys | Worker secrets, or this browser only | Never commit. Use the Worker for public visitors |

**Privacy:** the QR carries the full record (name, phone, email, branch). Anyone who scans a card sees it. Print only what you are comfortable showing. Scan logs store employee ID, result and time only.

**Hardening in place:** output escaping everywhere, strict image validation, origin allow-list, input limits, rate limits (KV), constant-time token check with throttling, no keys in the page, CSP `object-src 'none'`.

**Known limits:** GitHub Pages cannot set HTTP security headers; rate limiting without KV is per isolate; the origin check stops other websites, not scripted clients, so keep only free-tier keys on a public Worker.

Report a vulnerability by emailing the maintainer (see profile) instead of opening a public issue.
