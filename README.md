# BHS Events Ticketing

A Next.js event discovery and ticketing marketplace with a dark, violet-accented festival design system.

## Stack

- Next.js 15 App Router, React 19 and TypeScript
- Tailwind CSS
- Supabase Auth, PostgreSQL, Row Level Security and Storage
- Paystack payments, refunds and transfers
- Resend transactional email
- QR ticket issuance and organiser check-in

## Local setup

1. Install Node.js 20 or newer.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env.local` and fill in the required values.
4. Apply the Supabase migrations (see below).
5. Start the development server:

   ```bash
   npm run dev
   ```

Open http://localhost:3000.

## Environment variables

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase publishable/anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only elevated Supabase access; never expose to the browser |
| `NEXT_PUBLIC_SITE_URL` | Public site origin, including scheme |
| `PAYSTACK_SECRET_KEY` | Server-side Paystack API key |
| `PAYSTACK_PUBLIC_KEY` | Paystack public key for client integrations, if needed |
| `PAYSTACK_WEBHOOK_SECRET` | Paystack webhook signing secret |
| `RESEND_API_KEY` | Transactional email provider |
| `EMAIL_FROM` | Verified sender address |
| `EMAIL_ENCRYPTION_KEY` | 32-byte hex key used to encrypt retryable ticket-email payloads; generate with `openssl rand -hex 32` |
| `TICKET_TOKEN_ENCRYPTION_KEY` | Separate 32-byte hex key used to encrypt QR tokens for the authenticated ticket wallet; generate with `openssl rand -hex 32` |
| `CRON_SECRET` | Bearer secret for the scheduled settlement endpoint |

Never commit real credentials or service-role keys.

## Supabase database

The authoritative schema is in `supabase/migrations/`. Apply migrations in order using the Supabase CLI:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
npx supabase db push
```

The old `db/schema.sql` is retained only as a historical pointer and must not be applied.

### First administrator

1. Register the intended administrator account through the app.
2. In the Supabase SQL editor, promote that account using its exact email:

   ```sql
   update public.profiles
   set role = 'admin'
   where email = 'admin@example.com';
   ```

3. Sign out and sign back in, then open `/admin`.

Do not expose an administrator-role assignment endpoint to ordinary users.

## External services

### Paystack

Configure the following in Paystack:

- Successful charge webhooks to `https://YOUR_DOMAIN/api/webhooks/paystack`
- Refund lifecycle events: `refund.pending`, `refund.processing`, `refund.needs-attention`, `refund.failed`, `refund.processed`
- Transfer events: `transfer.success`, `transfer.failed`, `transfer.reversed`
- A signing secret stored as `PAYSTACK_WEBHOOK_SECRET`

Use test credentials and test webhooks before enabling live payments. Transfers require a funded Paystack balance and may require an administrator OTP approval.

### Resend

Verify the sending domain and configure `RESEND_API_KEY` and `EMAIL_FROM`. Ticket links are sent after payment verification. Ticket-email payloads are encrypted in the outbox using `EMAIL_ENCRYPTION_KEY`; the scheduled worker retries transient delivery failures. Keep both encryption keys stable and back them up securely. If it is not configured, email delivery falls back to a one-time attempt and cannot be retried.

### Supabase Auth

Set the site URL and redirect URLs in Supabase Auth. For Google OAuth, configure the Google provider and allow the callback URL:

`https://YOUR_DOMAIN/auth/callback`

### Storage

The `event-media` bucket is created by migration and is public for event banner delivery. Upload permissions are restricted to the owning organiser and event path.

### Scheduled jobs

`vercel.json` schedules `/api/cron/settlement` every minute. Set `CRON_SECRET` in the deployment environment. The endpoint expires abandoned checkout reservations, releases organiser earnings after the configured post-event holding period and retries failed ticket emails.

If your hosting plan does not support the configured cron frequency, schedule the same protected endpoint with another trusted scheduler.

## Useful routes

| Route | Purpose |
|---|---|
| `/` | Public event discovery homepage |
| `/events` | Searchable, filterable and paginated event directory |
| `/events/[slug]` | Event detail and checkout |
| `/auth/sign-up`, `/auth/sign-in` | Customer authentication |
| `/account` | Customer account |
| `/tickets` | Signed-in ticket wallet |
| `/account/orders` | Customer order history |
| `/organiser/start` | Organiser onboarding |
| `/organiser` | Organiser dashboard |
| `/organiser/events/new` | Create event drafts |
| `/organiser/payouts` | Bank setup and payout requests |
| `/organiser/analytics` | 30-day sales and event performance |
| `/admin` | Platform administration |
| `/admin/audit` | Administrative audit trail |
| `/admin/email` | Ticket email delivery and retry monitor |
| `/admin/support` | Customer support inbox with private internal notes |
| `/contact` | Public support request form |
| `/terms` | Draft terms of service (legal review required) |
| `/privacy` | Draft privacy notice (legal review required) |

## Validation

```bash
npm run typecheck
npm test
npm run lint
npm run build
```

GitHub Actions runs the same checks on pushes and pull requests.

## Current scope and operational notes

Implemented foundations include event discovery, organiser onboarding, draft event creation, event moderation, event and ticket-tier editing, ticket tiers, banner uploads, ticket design selection, Paystack checkout verification, free-ticket fulfilment, promo codes, ticket QR issuance, email delivery logging, check-in, attendee CSV export, commission configuration, payout requests, payout OTP handling, customer refund requests, full-order refunds with customer refund requests, audit trail, customer support inbox with database-enforced submission rate limits, private support notes and administrative controls.

Before a live launch, configure real service credentials, apply and verify all Supabase migrations, test Paystack in test mode, verify email delivery, configure the cron schedule, complete legal review of the draft terms and privacy notice, and perform end-to-end tests with real organiser and customer accounts.

Current limitations include full-order rather than partial refunds, manual Paystack Dashboard resolution for refunds marked `needs_attention`, organiser-specific commission overrides, richer analytics and additional operational reporting remain planned work.
