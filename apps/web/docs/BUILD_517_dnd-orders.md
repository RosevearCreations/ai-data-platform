# Build 517 — Devil n Dove

Open /dnd-orders as an owner. This view consumes `devilndove.order.inventory.summary` from `devilndove` through the existing authenticated Build 514 first-receipt reservation. See lib/build517-dnd-orders.ts for the exact data fields and scripts/verify-build-517.ts for a synthetic TEST example. No customer details or writes.

One SKU per order summary. Stock on hand includes reservations. Issued units have left stock. Approval applies to custom commissions. Multi-line orders require a source contract before inclusion. CAD and USD use integer cents. Total equals subtotal plus tax less credits. Counts cover both environments, labelled on each row, within 30 days and 1,000 receipts. Conflicting versions are flagged. An incomplete window suppresses completion counts. Source reports cannot establish independent acceptance or authorize payments. Production enrollment and actual source delivery require separate evidence.
