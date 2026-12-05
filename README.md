# SONORA — Event ticketing platform

## Neon database

The application uses Neon Postgres (PostgreSQL 17), database `sonora`, on the default `main` branch.

### Local setup

1. Copy `.env.example` to `.env.local`.
2. Set the Neon pooled connection string as `DATABASE_URL`.
3. Install dependencies with `npm install`.
4. Run `npm run dev`.

### Database schema

The initial schema is provisioned in Neon. It includes profiles, organisers and verification, event categories and events, event assets, ticket types and templates, promo codes, orders and order items, Paystack transaction records, digital tickets, QR check-ins, commission rules, a financial ledger, payouts, refunds, email delivery logs, notifications, audit logs, newsletter subscribers and platform settings.

Amounts are stored as integer minor units (kobo for NGN), not floating-point values. Paid tickets must only be issued after server-side payment verification and idempotent webhook processing.

### Environment variables

- `DATABASE_URL`: Neon pooled Postgres URL. Keep it server-side only; never expose it with a `NEXT_PUBLIC_` prefix.
- Paystack and email-provider credentials will be added when those integrations are implemented.

Do not run destructive migrations against production without review.
