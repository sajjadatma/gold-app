# Security

## Sessions and authentication

- Credentials live in server-side Postgres sessions; the browser holds only a random token in an `HttpOnly` cookie (digest-only storage server-side, so a database leak cannot hijack sessions).
- Idle (30 min) and absolute (12 h) timeouts are enforced server-side; logout and password reset revoke sessions immediately.
- CSRF: mutating requests with a cross-origin `Origin` header are rejected; cookies are `SameSite=Lax`; no bearer token exists in `localStorage`.
- New accounts are created only by consuming a single-use emailed link (invite or gated self-service); recovery and email changes use the same single-use, digest-stored challenge tokens with atomic consumption.
- New-password policy: ≥15 characters, rejects the bundled 10k most-common passwords and the account's email local part; failed logins throttle per (IP, email).
- Admin-created account emails never contain passwords.

## Tenant isolation

- Membership lookup on every brand-scoped request; unrelated ids return 404.
- Child resources are resolved through their brand (never by bare id alone).
- Superusers do not receive cross-tenant data access.
- Storage keys embed the brand id; every download re-checks membership.

## Uploads

- Server-generated storage keys; original filenames sanitized and kept only as metadata.
- Private storage by default; authenticated, non-public download endpoints.
- Extension and MIME allowlists plus magic-signature checks for processed formats.
- Configurable limits: PDF 50 MB, image 25 MB, font 20 MB, design source 150 MB, ZIP 250 MB, 500 extracted files, 500 MB expanded.
- ZIP: reject absolute paths, `..` traversal, symlinks, nested archives; enforce count/size limits while streaming.
- SVG: parse with `defusedxml`, reject DTD/entities, strip scripts, event handlers, `foreignObject`, external references; serve sanitized/original via download with `attachment` and no inline HTML rendering of untrusted SVG.
- Images: Pillow decode with pixel-count guard; reject decompression bombs.
- PDF: page-count and text-length limits; no heavy OCR infra.

## Secrets

- `.env` untracked; `.env.example` contains placeholders only.
- Provider/Instagram tokens never appear in API responses or logs.
- Missing credentials fall back to fake providers; no fabricated secrets.

## Authorization gates

- Only Owners activate profiles, manage members/social, approve/reject, and publish.
- Content Managers prepare drafts and cannot bypass approval.
- Failed-integrity assets cannot be approved; pending/queued assets cannot be approved.
- Publishing requires an approved draft, connected account, and no successful prior job for the draft.
- Approval and publish actions record actor and timestamp.

## External OCR

OCR is disabled by default. When enabled for scanned PDFs, the full document is sent to the configured vision provider (GPT-6 Luna) and the transcribed text is stored on the asset. Treat this as an external data-processing action: confirm the provider's retention policy and obtain brand consent before enabling it in production.

## Token storage

Instagram access tokens are stored only in `socialconnection.access_token`, never
serialized in API responses, and cleared on disconnect. Production deployments
must protect the database with encryption at rest and restricted network access.
No token is written to logs.

## Response headers

Application responses set `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`,
and `Referrer-Policy: same-origin`. Private previews are additionally served inline
with a restrictive content security policy.

## Errors and logging

- User-facing errors are actionable without stack traces, tokens, or filesystem paths.
- Sentry support from the template remains optional.
