# Operational review

The contract compatibility page recalculates gaps on each authenticated read using the seven configured application profiles. It separates telemetry, exact deployment matches and independent interface verification. Gaps count evidence requirements, not releases. The current discovery reader cannot certify full interfaces. The list is a follow-up queue, never an automatic release decision.

December 22 baseline: main f443ed50 failed deployment. Canonical ac924a79 returned databaseReady=false at 18:03 UTC. Neon returned HTTP 402. Restore quota, retry exact main and verify fresh production before releasing 518 onward individually. Review actual restore, authenticated browser and field evidence separately in #1119. No new roadmap scope authorized by this view.
