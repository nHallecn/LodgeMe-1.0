# LodgeMe Marketplace V2
This release is built on the audit-hardening branch, not a redesign of a third-party product. Monthly rentals and property viewings remain the primary use case. No schema migration is added by this feature branch beyond audit PR #17.

## Shipped
- Search URL holds city, text, room type, rent range, capacity and rental dates; predicates apply to the same room before paging. Results show the lowest matching monthly price. Public listing cards request compact payloads with only the first property photo and no room photos. Date intervals use the same half-open overlap as booking activation.
- Public room availability is a point-in-time check, not a guarantee. The existing locked booking transaction still decides whether a request can be accepted. Repeated identical pending requests return the existing ID.
- Device-local shortlist (up to 100 IDs), photo viewer, rent/deposit estimate, role-based dashboard screens, and return-to-listing login.
- Property-scoped reviews: only tenants with completed rentals can publish; aggregate and recent review list exclude reviewers without such a rental. No identity details are returned publicly. The DB unique property/user key prevents duplicate reviews.
- Honest marketplace copy: no invented ratings, testimonials, user counts, verification or payment guarantees.
- Host workspace uses real occupancy, recorded payments, outstanding invoice value and booking/viewing requests. Tenant pending booking withdrawal preserves booking history.
- Owners can approve/decline pending viewing requests. Tenant visit cancellation was previously wired to an owner-only endpoint and has been removed from the UI; a distinct cancellation state and workflow remain planned.

## Validation before deployment
Configure DB_SSL_CA_FILE with a trusted MySQL CA file for encrypted connections; the CI job copies the isolated container's CA rather than permitting insecure RSA public-key retrieval. The MySQL CI job provisions an isolated fresh database and tests same-room filters, date overlap, duplicate request protection, concurrent approval, and review eligibility. Run backend npm test, frontend npm run build, and staging MySQL integration on representative data: same room matching all filters; open-ended dates; overlapping and adjacent ranges; pending booking deduplication and concurrency; tenant vs owner access; viewing approval and stale decisions; empty, unavailable and failed search states; mobile gallery / form; shortlist after refresh and logout/login. Use audit migration and backup requirements in AUDIT_REMEDIATION.md.

## Next gates
Server-synced favorites, bilingual copy, review moderation, identity verification, listing moderation/reporting, messaging, MoMo collection and reconciliation, payment ledger, maps with privacy-aware coordinates, host calendar, image storage/CDN, observability, and production load tests. Completed booking status is a platform record, not independent identity or physical stay verification. No live payment provider or verified marketplace protection is represented in this release.
