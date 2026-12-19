# External Security Setup Checklist — Legal Partner / MY LEGAL TEAM

These security controls require **external cloud accounts, DNS records, credentials, or dedicated staged major-version upgrade branches** and cannot be completed safely from code alone.

> **Never commit real credentials, API keys, or secrets to Git.** Configure all values in Vercel / hosting environment settings only.

---

## 1. Private Object Storage & Malware Scanning (Documents)
Legal Partner currently stores uploaded documents (capped at 2 MB, MIME & magic-byte validated) inline as base64 in MongoDB (`contentBase64`).

**Required external setup:**
- Private S3-compatible bucket (AWS S3 or Cloudflare R2) with public access blocked and encryption at rest enabled.
- Least-privilege IAM access key (`s3:PutObject`, `s3:GetObject`, `s3:DeleteObject` scoped to the bucket).
- Malware scanner (ClamAV sidecar or managed scan webhook) with quarantine prefix before marking documents safe for download.

**Placeholder environment variables:**
```env
OBJECT_STORAGE_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
OBJECT_STORAGE_REGION=auto
OBJECT_STORAGE_BUCKET=legal-partner-documents-private
OBJECT_STORAGE_ACCESS_KEY_ID=<placeholder>
OBJECT_STORAGE_SECRET_ACCESS_KEY=<placeholder>
MALWARE_SCANNER_ENDPOINT=<placeholder>
MALWARE_SCANNER_API_KEY=<placeholder>
```

**Migration sequence:**
1. Back up MongoDB `marketplacedocuments`.
2. Add dual-read storage adapter supporting both `storageKey` (S3/R2) and legacy `contentBase64`.
3. Migrate a small test batch, verify SHA-256 checksums and ownership checks.
4. Keep `contentBase64` until full migration and backup restoration are verified.

---

## 2. Transactional Email Verification
**Required external setup:**
- Transactional email provider account (Resend, Postmark, AWS SES, etc.).
- Verified sending domain (`mylegalteam.cv`) with **SPF**, **DKIM**, and **DMARC** DNS records.

**Placeholder environment variables:**
```env
EMAIL_PROVIDER_API_KEY=<placeholder>
EMAIL_FROM_ADDRESS=noreply@mylegalteam.cv
APP_BASE_URL=https://www.mylegalteam.cv
```

---

## 3. Distributed Rate Limiting
Legal Partner now includes a serverless-compatible **MongoDB TTL-backed** distributed rate limiter (`checkDistributedRateLimit` in `server/src/utils/rateLimiter.ts`), wired into `/auth/login` and `/auth/register`.

If traffic scales beyond MongoDB TTL counter throughput, optionally provision **Upstash Redis**:
```env
UPSTASH_REDIS_REST_URL=<placeholder>
UPSTASH_REDIS_REST_TOKEN=<placeholder>
```

---

## 4. Same-Site Cookie-Only Auth (Optional CSRF Hardening)
To remove `lp_token` from `localStorage` and switch `lp_session` from `SameSite=None` to `SameSite=Lax`:
- Point the backend API to a subdomain of the same parent domain (e.g., `api.mylegalteam.cv`).
- Configure DNS, TLS, and `CLIENT_ORIGIN=https://www.mylegalteam.cv`.
- Verify cookie delivery across login, logout, dashboard navigation, and SSE streams before removing `localStorage` bearer fallback.

---

## 5. Staged Major Dependency Upgrades (GAP-01, GAP-02, GAP-03)
Run each in a **separate branch and staging environment** (do **not** run `npm audit fix --force` on `main`):
- `client/`: `next@14.2.35` → `next@15.5.x` (or `16.x`), verifying App Router, fonts, middleware, and production build.
- `server/`: `mongoose@8.x` → `mongoose@9.x`, verifying schemas, hooks, aggregations, and Atlas TLS connection.
- `server/`: `zod@3.x` → `zod@4.x`, verifying all request validation schemas.

---

## 6. MongoDB Atlas, Vercel & GitHub Console Controls
- **MongoDB Atlas:** Enable TLS 1.2+, restrict IP allowlist, use least-privilege app DB user, enable automated encrypted backups, and execute a periodic test restore.
- **GitHub:** Enable branch protection on `main` (require PR reviews + green CI), enable secret scanning and Dependabot alerts.
- **Vercel:** Rotate any credentials suspected of exposure, enforce HTTPS-only, and inspect `Content-Security-Policy-Report-Only` violations before promoting to enforced `Content-Security-Policy`.
