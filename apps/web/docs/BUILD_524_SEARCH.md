# Owner source search

Open /source-search from the currency ledger. The index is request-local and limited to the latest reconciled booking, inventory and ledger summaries visible to the authenticated owner. Each source reader checks the owner role and applies database scope. Conflicts are excluded. Search terms travel by POST. Only allowlisted citation fields leave the server. No free-text uploads, model calls or shared cache. The newest 1,000 receipts per reader and 30-day limits apply. A search miss cannot prove absence.

Run scripts/verify-build-524.ts with tsx using synthetic TEST records. Live access and independent receipt verification remain outstanding.
