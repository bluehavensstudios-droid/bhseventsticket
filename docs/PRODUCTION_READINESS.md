# Production readiness checklist

This checklist separates repository implementation from external configuration. A green GitHub Actions run does not mean the Supabase project, payment provider, email sender or production deployment has been configured.

## 1. Repository and release

- [ ] Review the open feature pull request against `main`; do not deploy an unreviewed branch.
- [ ] Confirm the latest GitHub Actions run is green for typecheck, unit tests, lint and production build.
- [ ] Review the complete diff and migration order before release.
- [ ] Confirm deployment uses Node.js 20 or newer.
- [ ] Confirm `NEXT_PUBLIC_SITE_URL` is the canonical HTTPS origin.

## 2. Supabase

- [ ] Create a production Supabase project and store its project reference securely.
- [ ] Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and server-only `SUPABASE_SERVICE_ROLE_KEY`.
- [ ] Apply all migrations in `supabase/migrations/` in numerical order with the Supabase CLI.
- [ ] Verify migration history includes 0001 through 0036.
- [ ] Confirm the `event-media` storage bucket exists and its policies restrict uploads to the owning organiser/event path.
- [ ] Confirm Row Level Security is enabled on all application tables and test buyer, organiser, admin and anonymous access separately.
- [ ] Configure Auth site URL, production redirect URLs, email verification and Google OAuth (if enabled).
- [ ] Promote the first administrator manually using a trusted SQL session. Never expose role promotion to a public form or signup metadata.
- [ ] Test account suspension and reactivation using a non-admin test account.

## 3. Paystack payments and refunds

- [ ] Start with Paystack test keys; use live keys only after end-to-end acceptance.
- [ ] Configure `PAYSTACK_SECRET_KEY`, `PAYSTACK_PUBLIC_KEY` and `PAYSTACK_WEBHOOK_SECRET`.
- [ ] Register `https://YOUR_DOMAIN/api/webhooks/paystack` as the charge, refund and transfer webhook endpoint.
- [ ] Verify the webhook signing secret matches the configured Paystack webhook signature.
- [ ] Test successful, failed, abandoned, expired and duplicate webhook deliveries.
- [ ] Test amount and currency mismatches; no order should become paid on a client callback alone.
- [ ] Test inventory restoration after failed or expired checkout.
- [ ] Test promo reservation, redemption and release under concurrent checkout attempts.
- [ ] Test customer refund requests, approval and rejection, and provider-failure recovery. Test full refunds while organiser proceeds are pending and after proceeds have become available.
- [ ] Test payout transfer success, failure and reversal before enabling automated transfers.
- [ ] Confirm the platform commission rule is explicitly configured before selling paid tickets.

## 4. Email delivery and scheduled work

- [ ] Verify the sending domain with Resend and configure `RESEND_API_KEY` and `EMAIL_FROM`.
- [ ] Generate a stable 32-byte encryption key with `openssl rand -hex 32`; set it as `EMAIL_ENCRYPTION_KEY` in the production secret store.
- [ ] Back up the encryption key securely. Do not rotate it without first planning how existing encrypted outbox rows will be handled.
- [ ] Configure `CRON_SECRET` and verify the host sends the exact `Authorization: Bearer ...` header.
- [ ] Confirm the protected `/api/cron/settlement` endpoint runs on the configured schedule.
- [ ] Check that stale checkout reservations expire, matured organiser ledger entries release, and failed ticket emails retry.
- [ ] Send a test ticket purchase email and verify the link opens the matching ticket; confirm duplicate webhook/retry deliveries do not create duplicate emails.
- [ ] Review `/admin/email` and `/admin/audit` as an administrator.

## 5. Operational acceptance

- [ ] Create a verified organiser using a separate test account.
- [ ] Create, edit and submit an event for moderation; test approval and rejection feedback.
- [ ] Create visible and hidden ticket tiers; test restore/hide, sales windows and capacity limits.
- [ ] Complete a paid purchase and a free purchase.
- [ ] Verify a ticket using its private QR token and confirm a second scan is rejected as already used.
- [ ] Confirm one organiser cannot view another organiser's attendees, check-in tools, exports or event editor.
- [ ] Export attendee CSV and verify spreadsheet-safe escaping.
- [ ] Submit a contact form message; test the per-email support rate limit and admin status/internal-note workflow.
- [ ] Test mobile layouts, keyboard navigation, focus states, form errors and screen-reader labels on critical flows.
- [ ] Check public event pages, metadata, sitemap, robots rules and 404 behaviour.
- [ ] Verify backups and rehearse a database restore before processing real orders.

## 6. Legal, privacy and customer operations

- [ ] Have qualified counsel review the terms, privacy notice, refund policy and organiser agreement before launch.
- [ ] Confirm the privacy notice accurately describes ticket-holder data, payment providers, email delivery, retention, support access and user rights.
- [ ] Define retention and deletion procedures for support messages, audit logs, email logs and ticket-holder information.
- [ ] Publish clear customer support and refund escalation channels.
- [ ] Define who handles Paystack refunds requiring manual attention and how the customer is updated.
- [ ] Confirm organiser payout timing, holds, fees and dispute handling are disclosed.

## Launch gate

Do not enable live paid checkout until the production database migrations and RLS policies have been verified, Paystack test flows pass, the cron worker is running, ticket delivery is verified, and the legal and operational checks above have named owners.
