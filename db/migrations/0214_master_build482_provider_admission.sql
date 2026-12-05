-- Build 482: exact exchanged provider credential must be linked to each new enrollment.
alter table app.master_build479_enrollment_proofs add column provider_exchange_receipt_id uuid unique references app.master_build481_provider_exchange_receipts(receipt_id);
-- Historical receipts remain intact; the runtime refuses unlinked new dispatches.
