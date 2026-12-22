# Booking and handover acceptance

The deterministic test follows a synthetic CAD 113 booking from a CAD 20 deposit to a CAD 93 balance payment and handover. It rejects tenant mismatch and conflicting replays. It does not issue transactions.

Browser prerequisites include a separate local test server on localhost port 3000, an authorized test owner with an example.invalid email starting with test, Playwright with Chromium on the test host, and the matching TEST-appointment version 2 record received through the enrolled nonproduction producer with current timestamps and a server-issued receipt ID. Run node scripts/owner-journey.cjs from apps/web with TEST_RECEIPT_ID, TEST_OWNER_EMAIL and TEST_OWNER_PASSWORD supplied by the isolated test environment. No production credentials. A missing record fails acceptance. Source and browser acceptance remain separate from the synthetic test.
