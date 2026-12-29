# Production recovery and migration review

Use the exact release checkout and its configured database. From the repository root run `pnpm --filter @rosevear/ai-data-web exec tsx scripts/review-release-migrations.ts`. The review opens a read-only transaction and does not print credentials or unknown database entry names.

- MATCH with aligned true confirms the migration filenames and checked relations. It does not certify data contents, migration file contents or live service.
- PENDING_MIGRATIONS means only trailing migrations are outstanding. Use the normal release migration path and repeat the review.
- EMPTY_HISTORY or REVIEW_HISTORY requires investigation of the target and its history. Do not stamp missing entries manually.
- If the review is unavailable, verify service and role access before interpreting the result.

For the quota incident, first confirm Neon access and the latest protected main. Compare history against that checkout before retrying. After deployment verify the exact provider revision and a fresh canonical challenge including database readiness. Run this script separately from production builds to avoid extra recurring traffic.
