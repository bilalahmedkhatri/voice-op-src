# P1 remediation — 28 October 2026

P0 framework/dependency upgrades were excluded. Existing uncommitted blog,
localization and workspace changes must be preserved.

## Implemented

- GZ-002: sample IDs and canonical filesystem containment, including symlinks.
- GZ-003: balance/ledger changes share one PostgreSQL function transaction;
  welcome registration, bonus, quota and session writes use one SQL statement.
- GZ-004/005/006/007: owner-scoped submission keys, atomic credit/quota reservation,
  reset checks, durable replay results and recovery of accepted async jobs.
  Definite 4xx rejection refunds once. Uncertain network/5xx outcomes retain the
  reservation and block blind resubmission; they require reconciliation.
  Saved-job retry does not debit again.
- GZ-008: explicit destination/type/title forwarding and authenticated capability
  checks. **Instagram and dedicated Reels publishing remain unsupported upstream.**
  They are disabled/rejected instead of accidentally publishing a Facebook post.
  This corrects wrong routing; it does not implement those absent features.
- GZ-009: remote scheduled Facebook cancellation/update first, local state second.
  Unsupported/unauthorized gateways fail without changing local queue state.
- GZ-011: preserve enforced 3/10/50 account limits and balance-based premium access;
  align public copy/packages and serialize DB connection-count enforcement.
- GZ-014: process/poll/delete share the server-only gateway base.
- GZ-016: runtime request validation and model/provider/voice catalog verification.
- GZ-028: unavailable storage never becomes a fabricated guest identity; failed
  ordinary background checks preserve the mounted account workspace.
- GZ-032: full SQL documents and versioned migrations run in one locked transaction;
  required failure rolls back and exits nonzero without logging credentials.

## Required rollout

Status at this checkpoint: the real-production-copy branch test and live accounting
migration have passed; the user-approved three grants are applied to apps 1 and 2.
No hosted source deployment was performed. Both configured gateway capability
probes timed out/unreachable, so real provider/Meta acceptance remains pending.
The temporary test branch was cleaned up. The instructions below remain the
repeatable procedure for future environments.

1. Test migration 202610280001_p1_operations on an isolated branch of the actual
   user database; inspect compatibility and apply with npm run db:migrate.
   Never target the blog database. Missing accounting functions fail closed.
   Public payments and unverified payment callbacks remain disabled.
2. Deploy matching gateway TTS/Facebook changes and explicitly grant the new read
   /api/v1/facebook/capabilities, update /api/v1/facebook/posts/{post_id} and delete
   /api/v1/facebook/posts/{post_id} routes through the existing bootstrap workflow.
   App owners/keys are reused; permissions are not bypassed.
3. Restart/deploy frontend and verify real login, TTS/B2, media and Meta flows.
   Local source/env edits do not configure hosting production.

The initial isolated gateway copy could not import its router. An elevated
recheck of the original checkout found the original router valid; it was not
modified. Final gateway regressions are run in the original checkout. The initial
cross-drive isolated Next build could not resolve linked dependencies, so the
final build is also run in the original checkout, preserving dependency versions.

## Verification

npm run test:p1 covers validation, missing migration, debit confirmation, request
replays, Retry-After, accepted-job recovery, unsupported destinations, forwarded
fields and remote-first queue changes. Existing ownership/blog/i18n suites remain.

Optional SQL suite: install @electric-sql/pglite separately, set PGLITE_MODULE to
its absolute package path, run node tests/p1-sql.test.cjs. It executes the actual
schema/migration without opening configured Neon. PGlite serializes one embedded
connection; independent-connection PostgreSQL lock contention needs branch checks.
Gateway helper tests use isolated SQLite and mocked Meta, not live permissions.
