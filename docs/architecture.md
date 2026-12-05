# BHSEventsTicket — implementation architecture

## Product shape

A multi-organiser event marketplace with three roles: platform administrator, event organiser and ticket buyer/attendee. A single user identity can act as a buyer and organiser; permissions are granted by server-side role and organiser ownership checks.

## Application layers

- **Web:** Next.js App Router, TypeScript, Tailwind CSS and accessible reusable UI.
- **Application services:** server-only modules for event publishing, ticket inventory, orders, payment verification, commission calculation, ticket issuance, check-in and payouts.
- **Database:** PostgreSQL. The initial relational schema is in `db/schema.sql`.
- **Authentication:** provider-backed sessions with Google OAuth and email/password. User IDs map to `profiles.id`.
- **Payments:** Paystack as the Nigerian primary gateway. Browser redirects are not proof of payment; verify server-to-server and validate webhook signatures.
- **Email:** transactional provider adapter (Resend or equivalent), with delivery records in `email_logs`.
- **Files:** private object storage for verification documents and public/optimised storage for event artwork.
- **Tickets:** cryptographically random QR bearer tokens; store only token hashes and validate on the server.

## Route map

| Route | Purpose |
| --- | --- |
| `/` | Public discovery homepage |
| `/events/[slug]` | Public event sales page |
| `/checkout/[orderReference]` | Checkout and order review |
| `/tickets` | Signed-in buyer ticket wallet |
| `/tickets/[publicId]` | Ticket detail |
| `/organiser/start` | Organiser onboarding |
| `/organiser/events/new` | Event creation wizard |
| `/organiser/events/[id]` | Edit and manage an event |
| `/organiser/dashboard` | Organiser analytics overview |
| `/organiser/attendees` | Attendee list and exports |
| `/organiser/check-in` | QR scanning and manual lookup |
| `/admin` | Platform administration |
| `/admin/commissions` | Commission rules and change history |
| `/api/payments/paystack/webhook` | Signed payment webhook |
| `/api/tickets/[publicId]/validate` | Authorised ticket validation |

## Financial invariants

1. Prices and amounts are stored as integer minor units.
2. The server calculates totals and commission; client-supplied amounts are never authoritative.
3. Each payment provider reference and ledger idempotency key is unique.
4. A paid order can only be finalised after server-side provider verification.
5. Ticket issuance and ledger posting are idempotent.
6. Commission rules are resolved by specificity (event, organiser, platform default) and the applied values are preserved in the financial ledger.
7. Ticket inventory reservation, expiry and release are atomic database operations.
8. Refunds invalidate the corresponding tickets and write reversal ledger entries.

## Current implementation status

- [x] SONORA-inspired responsive discovery homepage (initial visual foundation).
- [x] Typed public event catalogue for the first marketplace slice.
- [x] Public event detail pages and interactive ticket quantity selection.
- [x] PostgreSQL schema foundation for marketplace, orders, tickets, ledger, commissions, payouts, notifications and audit records.
- [ ] Persistent database connection and migrations.
- [ ] Authentication, OAuth and role-based server authorisation.
- [ ] Organiser onboarding and persisted event creation.
- [ ] Inventory reservations, checkout and Paystack integration.
- [ ] Verified payment webhooks, commission ledger and ticket issuance.
- [ ] Email delivery, PDF tickets and QR check-in.
- [ ] Organiser and administrator dashboards.
- [ ] End-to-end, security and production deployment testing.

The event catalogue currently used by the public UI is explicitly sample content. It is not a production event database and cannot accept payment. No purchase, ticket issuance, payment or settlement should be represented as complete until the corresponding server workflow is implemented and tested.
