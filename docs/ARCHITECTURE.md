# BHSEventsTicket — Architecture & Delivery Plan

## Product capabilities
One identity can act as a ticket buyer and an event organiser. Platform administration is a separate protected capability.
- Customer: discover events, checkout as guest or signed-in buyer, access purchased tickets.
- Organiser: manage their organisation, events, ticket inventory, attendees, check-ins and settlement views.
- Administrator: moderate the marketplace, verify organisers, configure commissions and oversee financial records.

Signup metadata must never grant administrator access.

## Selected stack
- Next.js 15 App Router, React 19 and TypeScript.
- Tailwind CSS and accessible reusable components.
- Supabase Auth (email/password and Google OAuth), PostgreSQL and Row Level Security.
- Supabase Storage for event media.
- Paystack for NGN checkout, server-side verification and signed webhooks.
- Resend for transactional email delivery and retry logging.
- Server-only service-role operations for inventory, payment, ticket issuance, refunds and payouts.

## Database foundation
Migration 0001 creates profiles, organisers, categories, events, event images, ticket types, promo codes, orders, order items, payment transactions, commission rules and entries, organiser balances, payouts, refunds, tickets, check-ins, promo redemptions, notifications, email logs, audit logs and platform settings.

Migration 0002 prevents users from changing their own account role or self-verifying an organiser. Orders, payment records, tickets, balances, refunds, payouts and check-in writes have no browser write policy.

All money is stored as integer minor units (kobo for NGN). Commission rates are configuration records rather than frontend constants. Completed orders will retain a calculation snapshot so future rate changes cannot rewrite historical settlements.

## Security invariants
1. Public visitors read only published public events and their visible ticket tiers.
2. Organisers manage only resources attached to their own organiser record.
3. Buyers read only their own orders and tickets.
4. Admin privileges are granted by trusted operators, never signup metadata.
5. Browser clients never receive the service-role key or Paystack secret.
6. Payment success is accepted only after server-side provider verification or a verified webhook.
7. Ticket issuance is idempotent and occurs only after verified payment. Free orders use a separate trusted completion path.
8. Inventory reservation and release use atomic database operations.
9. QR payloads contain opaque random secrets; the database stores only token hashes.
10. Financial mutations create ledger/audit records and are never performed using client-supplied totals.

## Route plan
- / — marketplace landing and discovery
- /events/[slug] — public event page
- /checkout/[orderId] — checkout review and payment handoff
- /tickets — customer ticket wallet
- /tickets/[ticketId] — ticket detail
- /auth/sign-in, /auth/sign-up, /auth/callback
- /account — signed-in account home
- /organiser/start — organiser onboarding
- /organiser — organiser dashboard
- /organiser/events/new and /organiser/events/[eventId]
- /organiser/events/[eventId]/attendees and /organiser/events/[eventId]/check-in
- /admin — platform overview
- /admin/events, /admin/users, /admin/organisers
- /admin/finance, /admin/commissions, /admin/settings
- /api/payments/initialize, /api/payments/verify, /api/webhooks/paystack
- /api/tickets/[ticketId], /api/check-in/validate

## Milestones
1. Foundation: schema, RLS, auth, profiles and environment setup.
2. Marketplace: database-backed discovery, categories, filtering, pagination and event pages.
3. Organiser: onboarding, event editor, media, ticket tiers and publishing.
4. Commerce: atomic reservation, Paystack initialization, verification, webhook idempotency and commission snapshots.
5. Fulfilment: opaque QR ticket issuance, ticket wallet/PDF and email delivery.
6. Operations: organiser analytics, attendee exports, scanning, payouts and admin controls.
7. Hardening: E2E tests, security review, mobile QA, accessibility, performance and deployment.

## Required external configuration
Create a Supabase project and configure its project URL and anon key. Enable Google OAuth in Supabase. Keep the service-role key only in server deployment secrets. Configure Paystack test/live keys and webhook URL. Configure Resend and a verified sender domain. Never commit real secrets.

## Implementation status
- [x] SONORA-inspired public landing foundation.
- [x] Relational marketplace schema and initial RLS.
- [x] Role escalation and organiser-verification guards.
- [x] Supabase browser/server client factories.
- [x] Email/password and Google OAuth actions and callback.
- [x] Sign-in, registration and protected account landing pages.
- [x] Zod authentication validation.
- [x] Integer minor-unit commission calculator.
- [ ] Apply migrations to a live Supabase project and verify policies.
- [ ] Database-backed public event discovery and detail pages.
- [ ] Organiser onboarding and event editor.
- [ ] Paystack payments, ticket issuance, email and check-in.
- [ ] Admin operations, tests and deployment verification.


## Additional implementation notes

- Supabase migrations 0001–0012 are the authoritative schema. The older db/schema.sql file is deprecated and must not be applied.
- Organisers can create draft events with multiple ticket tiers. Drafts are submitted for moderation; only an administrator can publish them.
- Checkout creates a 15-minute atomic inventory reservation and calculates commissions using the active database rule. No commission rate is hardcoded; the administrator must configure a default rate before platform commission is collected.
- Free ticket orders are fulfilled without Paystack. Paid orders are completed only after Paystack's server-side verify endpoint confirms reference, status, currency and amount.
- Paystack webhook signatures are checked with HMAC SHA-512. Ticket QR tokens are random bearer secrets; only SHA-256 hashes are stored.
- A scheduled server-side call to expire_stale_checkout_orders() is still required. Configure it with Supabase Cron or a trusted scheduler at roughly one-minute intervals.
- Email delivery requires a Resend API key and verified sender. Failed delivery is logged; operational retry tooling remains to be built.
- Event banner uploads, organiser payout recipient onboarding, refund processing, exports, and full admin financial operations remain incomplete.
