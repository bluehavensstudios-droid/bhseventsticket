# BHSEventsTicket — Architecture

## Product

A multi-role event discovery and ticketing marketplace with a SONORA-inspired dark, violet-accented festival identity.

- **Customers** discover events, purchase free or paid tickets, access their ticket wallet and receive digital admission passes.
- **Organisers** complete verification, create and edit events, configure ticket tiers, manage attendees, scan tickets and request payouts.
- **Administrators** moderate events and organisers, configure commissions, review customer refund requests, oversee refunds and payouts, manage users, review audit history, monitor email delivery and handle support messages.

## Stack

- Next.js 15 App Router, React 19 and TypeScript
- Tailwind CSS and custom responsive design system
- Supabase Auth, PostgreSQL, Row Level Security and Storage
- Paystack NGN checkout, verification, refunds and transfers
- Resend transactional email
- QR-code ticket issuance and organiser check-in
- GitHub Actions: typecheck, unit tests, lint and production build

## Data and security model

The authoritative schema is the ordered SQL migration history in `supabase/migrations/` (0001–0036 at the time of this update). Do not apply the historical `db/schema.sql`.

Core entities include profiles, organisers, event categories, events, event images, ticket types, promo codes, orders, order items, payment transactions, commission rules and entries, organiser balances, ledger entries, payouts, refunds, tickets, check-ins, notifications, email logs, encrypted email outbox, audit logs, support messages and platform settings.

Security invariants:

1. Public visitors read only published public events and visible ticket tiers.
2. Organisers can manage only records belonging to their organiser account. Attendee, check-in and CSV access verifies event ownership.
3. Buyers read their own orders and tickets through Row Level Security.
4. Administrator privileges are assigned by trusted operators, never signup metadata.
5. The Supabase service-role key and Paystack secret remain server-only.
6. Payment success requires server-side Paystack verification or a valid signed webhook; client callbacks alone do not fulfil orders.
7. Checkout reservations and ticket issuance are transactional database operations.
8. Ticket QR codes contain opaque random bearer tokens; only token hashes are stored in the database.
9. Check-in is an atomic owner-authorized operation; a ticket can only be accepted once.
10. Financial mutations are performed server-side and recorded in ledger/audit data.
11. Retryable ticket-email payloads are encrypted with AES-256-GCM when `EMAIL_ENCRYPTION_KEY` is configured. Stable provider idempotency keys reduce duplicate email delivery.
12. Support submissions are validated and rate-limited in a database function; admin notes are internal-only.

## Important routes

| Route | Purpose |
|---|---|
| `/` | Public event discovery |
| `/events/[slug]` | Event details and checkout |
| `/tickets` | Signed-in ticket wallet |
| `/tickets/[publicId]` | Private digital ticket; requires its secret token |
| `/account` | Customer account |
| `/organiser` | Organiser dashboard |
| `/organiser/events/[eventId]/edit` | Event and ticket-tier editor |
| `/organiser/events/[eventId]/attendees` | Event attendee management |
| `/organiser/events/[eventId]/check-in` | QR check-in |
| `/admin` | Platform administration |
| `/admin/events` | Event moderation |
| `/admin/audit` | Administrative audit trail |
| `/admin/email` | Ticket email outbox and attempt history |
| `/admin/support` | Customer support inbox |
| `/contact` | Public support request form |
| `/api/payments/initialize` | Atomic checkout reservation and payment initialization |
| `/api/webhooks/paystack` | Signed Paystack charge, refund and transfer events |
| `/api/check-in/validate` | Authenticated ticket validation |
| `/api/cron/settlement` | Protected reservation expiry, settlement and email retry worker |

## Local development

1. Use Node.js 20 or newer.
2. Install dependencies with `npm install`.
3. Copy `.env.example` to `.env.local` and configure local service credentials.
4. Apply Supabase migrations in order.
5. Run `npm run dev`.

Validation commands: `npm run typecheck`, `npm test`, `npm run lint` and `npm run build`.

## External services and operational dependencies

- Supabase project, Auth redirect URLs, Storage bucket and all ordered migrations.
- Paystack keys and charge/refund/transfer webhooks.
- Resend verified sender and stable `EMAIL_ENCRYPTION_KEY`.
- A trusted scheduler calling `/api/cron/settlement` with `CRON_SECRET`.
- A configured commission rule before paid ticket sales.
- Qualified legal review of terms, privacy, refunds and organiser agreements.

See [PRODUCTION_READINESS.md](./PRODUCTION_READINESS.md) for the pre-launch checklist.

## Current boundaries

- Refunds currently support full-order refunds, not partial ticket refunds.
- Refunds requiring additional customer bank details need manual Paystack Dashboard handling.
- End-to-end browser tests and production Supabase/Paystack verification remain release tasks; CI success alone does not prove external service configuration.
- Organiser-specific commission overrides and richer operational analytics remain future work.
