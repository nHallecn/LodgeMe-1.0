# Audit remediation / deployment notes

This is a draft change; do not deploy without a staging migration, backup and verification.

## Intentional behavior changes
- Pending booking requests do not reserve inventory. Landlord approval is serialized on the room row. Active bookings use half-open intervals, with a null end date meaning open-ended. Pending requests can coexist; only non-overlapping requests can become active. DELETE cancels pending bookings instead of erasing history.
- Room availability responses combine the manual acceptance flag with current active occupancy. Property counters returned by the API derive from actual room inventory. Stored counters remain legacy fields.
- Payment editing/deletion is disabled until an auditable correction/reversal workflow exists. Unpaid invoice cancellation retains the record; paid invoices are not modified by status updates.
- Tenant maintenance tickets require a current active rental. Tenants retrieve their own tickets through /user; room-wide lists are landlord/admin only.
- New passwords require at least 12 characters and at most 72 UTF-8 bytes. Existing passwords are not reset.
- Property search defaults to 50 properties and supports limit 1–100 and offset. The browse page implements previous/next controls with 24 listings per page. Matching room filters select properties; their full inventories remain visible.

## Existing database
MySQL 8.0.16+ is required. For new installs use the root setup SQL. Existing installs need backend/migrations/001_integrity.sql. First run its preflight SELECT statements separately and stop if any return records. Inspect SHOW CREATE TABLE for actual foreign key names, back up and restore-test, stop application writes, then apply DDL on a staging copy. MySQL DDL autocommits; do not blindly rerun partial migrations. Do not run the migration on a newly created hardened schema. A property or room with linked history cannot be hard-deleted; archiving UI is follow-up work.

## Configuration
Set JWT_SECRET to a strong random value and NODE_ENV=production. Set CORS_ORIGINS to the exact comma-separated frontend origin(s), without trailing slashes or paths. Local defaults: localhost ports 5173, 3000, 8081. Rate limiting is process-local and uses Express's default trust proxy policy; configure trusted proxy boundaries and a shared gateway rate limiter for a multi-instance deployment. Keep Base64 image upload support temporarily, with a 10MB JSON cap for property writes and 128KB for other JSON bodies. Migrate to object storage separately.

## Verification
Run `cd backend && npm test`. Unit tests cover authorization, validation, booking state transitions and limiter behavior. Before release use disposable MySQL staging data with two tenants and two landlords: verify cross-account access is rejected, two competing approvals produce only one active booking, adjacent intervals work, open-ended conflicts are rejected, cancellation retains data, financial ownership is derived, deletion of linked rooms/properties is blocked, and CORS permits only configured origins. Test actual frontend flows and deploy configuration.

## Remaining work
Verified identity and ownership, email verification, payment-provider reconciliation/idempotency and allocations, audited financial reversals, soft archiving, verified rental reviews, shared rate limiting, image storage, dependency lockfiles, monitoring and backups, load tests. Existing incorrectly attributed financial rows must be investigated manually. No live load or penetration tests have been performed.
