// Build 470 — legacy screens stay addressable and their security evidence intact.
// This is a presentation-only split; it grants no new role or trust capability.
export const BUILD470_ARCHIVED_PATHS = [
  "/acceptance-advancement",
  "/acceleration-closure",
  "/original-host-continuity",
  "/production-learning-vii",
  "/performance-baseline",
  "/experience-telemetry",
  "/route-performance",
  "/performance-observatory",
  "/master-shell-contracts",
  "/master-shell-registry",
  "/master-shell-ingestion",
  "/master-completion",
  "/basic-controls",
  "/basic-operator-actions",
  "/basic-alerts",
  "/source-onboarding-pilot",
  "/yw561-signer-receipt-replay-closure",
  "/yw561-live-signer-owner-recheck",
  "/yw561-trusted-source-health-activation",
  "/yw561-owner-decision-runtime-connection",
  "/yw561-independent-connection-sync",
  "/yw562-live-connection-continuity",
  "/yw562-runtime-ql422-readiness",
  "/yw562-protected-activation",
  "/yw562-runtime-activation-closure",
  "/yw562-receiver-health-continuity"
] as const;
const archived = new Set<string>(BUILD470_ARCHIVED_PATHS);
export function isNavigationPathActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}
export function splitNavigationItems<T extends { href: string }>(items: readonly T[]) {
  return { current: items.filter(item => !archived.has(item.href)),
    historical: items.filter(item => archived.has(item.href)) };
}
