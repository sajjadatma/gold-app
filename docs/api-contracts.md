# API Contracts

Base: `/api/v1`. Auth: server-side cookie sessions (`HttpOnly` `zarnegar_session`; `Secure` + `__Host-` prefix on https). Login sets the cookie and returns the user; `POST /login/logout` revokes the session server-side; idle 30 min / absolute 12 h enforced from the session row; mutating requests with a cross-origin `Origin` header are rejected. Errors use FastAPI `detail`. All brand routes require membership; non-members receive `404`.

## Accounts

- Signup is email-verified: `POST /users/signup-email` (gated by `ALLOW_OPEN_SIGNUP`, off for the invite-only beta) or superuser `POST /users/invites` emails a single-use setup link; `POST /users/signup` consumes it, sets the password (≥15 chars, common-password checked), and logs the browser in.
- Password recovery emails a single-use link; `POST /reset-password/` consumes it, revokes all sessions, and applies the policy.
- Email changes require the current password plus confirmation from the new address (`POST /users/me/email-change`, `POST /users/me/email-confirm`); `PATCH /users/me` no longer accepts `email`.
- Admin-created account emails never contain the password.

## Template (kept paths)

`POST /login/access-token` (now sets the session cookie), `POST /login/logout`, `POST /login/test-token`, `POST /password-recovery/{email}`, `POST /reset-password/`, `GET/PATCH /users/me`, `PATCH /users/me/password`, `GET /users/` (superuser), health check.

## Brands and team

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| GET | `/brands` | any user | Brands the caller belongs to |
| POST | `/brands` | any user | Create brand; caller becomes owner |
| GET | `/brands/{brand_id}` | member | Brand detail |
| GET | `/brands/{brand_id}/members` | member | List members |
| POST | `/brands/{brand_id}/members` | owner | Add existing user by email + role |
| PATCH | `/brands/{brand_id}/members/{membership_id}` | owner | Change role |
| DELETE | `/brands/{brand_id}/members/{membership_id}` | owner | Remove member (not last owner) |

## Import and profile

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | `/brands/{brand_id}/imports` | member | Multipart multi-file upload; returns import |
| GET | `/brands/{brand_id}/imports` | member | List imports |
| GET | `/brands/{brand_id}/imports/{import_id}` | member | Import detail with assets |
| POST | `/brands/{brand_id}/imports/{import_id}/analyze` | member | Enqueue/execute brand intelligence |
| GET | `/brands/{brand_id}/assets` | member | Asset library, optional type filter |
| GET | `/brands/{brand_id}/assets/{asset_id}/download` | member | Authenticated original download |
| DELETE | `/brands/{brand_id}/assets/{asset_id}` | owner | Remove asset from active use |
| GET | `/brands/{brand_id}/profile` | member | Latest profile version |
| PATCH | `/brands/{brand_id}/profile/{profile_id}` | owner | Correct `profile_json` |
| POST | `/brands/{brand_id}/profile/{profile_id}/activate` | owner | Activate; archives previous |

## Models

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| GET | `/brands/{brand_id}/models` | member | List models |
| POST | `/brands/{brand_id}/models` | member | Create virtual or real model |
| GET/PATCH | `/brands/{brand_id}/models/{model_id}` | member | Detail/update |
| POST | `/brands/{brand_id}/models/{model_id}/references` | member | Upload reference image |
| GET | `/brands/{brand_id}/models/{model_id}/references/{ref_id}/download` | member | Private reference |
| POST | `/brands/{brand_id}/models/{model_id}/generate-previews` | member | Virtual previews job |
| POST | `/brands/{brand_id}/models/{model_id}/canonical` | member | Mark canonical reference |
| POST | `/brands/{brand_id}/models/{model_id}/consent` | member | Record consent (real model) |
| POST | `/brands/{brand_id}/models/{model_id}/default` | member | Set default ready model |

## Products

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| GET/POST | `/brands/{brand_id}/products` | member | List/create; create assigns an automatic `ZN-NNNNNN` SKU unless the merchant supplies one and honors `creation_request_id` for retry-safe registration |
| GET | `/brands/{brand_id}/products/catalog` | member | Lightweight searchable catalog: `q` (name/SKU with Persian normalization), `category`, `status` (active/archived/all), `readiness`, `sort` (newest/oldest/name/price), `page`, `page_size`; returns readiness + primary image + image count only |
| GET/PATCH | `/brands/{brand_id}/products/{product_id}` | member | Detail/update; PATCH rejects clearing the name, folds Persian digits in numerics, syncs the normalized SKU mirror |
| POST | `/brands/{brand_id}/products/{product_id}/archive` | member | Archive |
| POST | `/brands/{brand_id}/products/{product_id}/restore` | member | Restore an archived product |
| POST | `/brands/{brand_id}/products/{product_id}/images` | member | Upload image + quality check + SHA-256 duplicate rejection within the product |
| DELETE | `/brands/{brand_id}/products/{product_id}/images/{image_id}` | member | Retire a source photo (soft removal; historical references stay resolvable) |
| POST | `/brands/{brand_id}/products/{product_id}/images/{image_id}/replace` | member | Replace a source photo with a new upload, keeping the retired record |
| GET | `/brands/{brand_id}/products/{product_id}/images/{image_id}/download` | member | Private image (including retired historical sources) |
| POST | `/brands/{brand_id}/products/{product_id}/images/{image_id}/primary` | member | Set primary |

## Generation and integrity

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | `/brands/{brand_id}/generations` | member | Create request; validates active profile, active product and active source image |
| GET | `/brands/{brand_id}/generations` | member | List requests; optional `product_id` filter and `limit` (1–50) for product-scoped history |
| GET | `/brands/{brand_id}/generations/{gen_id}` | member | Detail with assets |
| POST | `/brands/{brand_id}/generations/{gen_id}/retry` | member | Retry failed generation; refuses archived products |
| GET | `/brands/{brand_id}/generated-assets/{asset_id}/download` | member | Private generated image |

Fidelity review policy (MVP1 product decision): generated assets are always
flagged `needs_review` for **manual** Owner comparison against the source
photo; no automatic AI verification runs anywhere in the workflow. Failed
historical assets remain blocked from approval.

## Content and approval

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| POST | `/brands/{brand_id}/drafts` | member | Draft from generated asset |
| GET | `/brands/{brand_id}/drafts` | member | List |
| GET/PATCH | `/brands/{brand_id}/drafts/{draft_id}` | member | Detail/manual edit |
| POST | `/brands/{brand_id}/drafts/{draft_id}/generate-caption` | member | Primary + alternatives + CTA + hashtags |
| POST | `/brands/{brand_id}/drafts/{draft_id}/submit` | member | `draft → needs_approval` |
| POST | `/brands/{brand_id}/drafts/{draft_id}/approve` | owner | Requires integrity not failed/pending; audits approver |
| POST | `/brands/{brand_id}/drafts/{draft_id}/reject` | owner | `→ rejected` |

## Social and publishing

| Method | Path | Role | Purpose |
| --- | --- | --- | --- |
| GET | `/brands/{brand_id}/social` | member | Connection status (never token) |
| PUT | `/brands/{brand_id}/social` | owner | Configure connection; fake by default |
| DELETE | `/brands/{brand_id}/social` | owner | Disconnect |
| POST | `/brands/{brand_id}/drafts/{draft_id}/publish` | owner | Queue publish; draft must be approved |
| GET | `/brands/{brand_id}/drafts/{draft_id}/publish-jobs` | member | Publish history/state |
| POST | `/brands/{brand_id}/publish-jobs/{job_id}/retry` | owner | Safe retry after failure |
