import { appendFile, mkdir, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import path from "node:path";

const suite = process.argv[2];
if (!["promotion", "legacy"].includes(suite)) {
  console.error("Usage: node ci-suite-runner.mjs <promotion|legacy>");
  process.exit(2);
}

const suites = {
  promotion: [
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-production-readiness-regression.ts"], "Production database readiness regression: quoted PostgreSQL relation"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-517.ts"], "Build 517 Commission, inventory and order reconciliation"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-518.ts"], "Build 518 Booking, handover and payment reconciliation"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-519.ts"], "Build 519 Inventory balances and procurement"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-520.ts"], "Build 520 Currency-aware ledger reconciliation"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-521.ts"], "Build 521 Cash flow forecast"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-522.ts"], "Build 522 Governed local inference"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-523.ts"], "Build 523 AI request budget"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-529.ts"], "Build 529 Operational evidence gaps"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-527.ts"], "Build 527 Synthetic booking journey"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-526.ts"], "Build 526 Isolated restore drill"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-525.ts"], "Build 525 Scheduled ledger review"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-524.ts"], "Build 524 Owner source search"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-516.ts"], "Build 516 Yard Workers job schedule and invoice reconciliation"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-515.ts"], "Build 515 iCamp financial reconciliation"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-514.ts"], "Build 514 source-owned business event scope and replay safety"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-513.ts"], "Build 513 seven-application capability and deployment compatibility"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-512.ts"], "Build 512 durable signed test receipt re-verification"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-511.ts"], "Build 511 master identity and signed transport boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-510.ts"], "Build 510 exact production deployment readback"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-509.ts"], "Build 509 current seven-app operational evidence boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-508.ts"], "Build 508 authorized promotion safety predicates"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-507.ts"], "Build 507 correlated end-to-end journey evidence regression"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-506.ts"], "Build 506 mobile reflow and operations pagination"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-505.ts"], "Build 505 seven-application owner navigation"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-504.ts"], "Build 504 unified work queue boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-503.ts"], "Build 503 scheduling workload and scoped conflicts"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-502.ts"], "Build 502 workflow simulation boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-501.ts"], "Build 501 exact knowledge passage retrieval"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-500.ts"], "Build 500 shared gateway transport boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-499.ts"], "Build 499 journey evidence scope and analytics"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-498.ts"], "Build 498 procurement calculations and scope boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-497.ts"], "Build 497 cash flow calculations"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-496.ts"], "Build 496 financial reconciliation boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-495.ts"], "Build 495 scoped business intelligence"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-494.ts"], "Build 494 cost scenario boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-493.ts"], "Build 493 backup and recovery coverage boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-483.ts"], "Build 483 exact live receiver trust receipt verification"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-482.ts"], "Build 482 provider admission and recovery boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-481.ts"], "Build 481 real provider exchange validation boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-480.ts"], "Build 480 provider-linked signed receiver TEST readback boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-479.ts"], "Build 479 signed enrollment proof and reconciliation boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-478.ts"], "Build 478 signed scoped broker TEST ACK and custody boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-477.ts"], "Build 477 actual provider token verification boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-476.ts"], "Build 476 three-signature synthetic receipt ingestion boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-475.ts"], "Build 475 signed relay boot epoch and no-restart authority checks"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-474.ts"], "Build 474 current independently verified operational ACK boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-473.ts"], "Build 473 exact provider proof and immutable notification boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-472.ts"], "Build 472 seven-source heartbeat and observed recovery boundaries"],
    ["pnpm", ["typecheck"], "workspace typecheck"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-470.ts"], "Build 470 primary master navigation, archived routes and retained security screens"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-469.ts"], "Build 469 Rosie handover, return visits and contribution source evidence checks"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-seven-app-release-revisions.ts"], "Exact Vercel source SHA custody and fail-closed release alignment checks"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-468.ts"], "Build 468 Rosie booking-path parity, last-slot contention and no false settlement checks"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-467.ts"], "Build 467 field offline replay, weather delay and no-work safety boundary tests"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-466.ts"], "Build 466 YW North bed original signed change-order trace and acceptance holds"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-operator-page-readability.ts"], "Webhook form and acceptance grid scoped readability checks"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-463.ts"], "Build 463 free repair stages and guest/map witness holds"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-464.ts"], "Build 464 paid add-on settlement and inventory missing-evidence holds"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-465.ts"], "Build 465 offline and duplicate event replay integrity"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-463-465-integration.ts"], "Build 463–465 owner-only Site 12 backlog dashboard integration"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-462.ts"], "Build 462 seven-source signed closure freshness and anti-false-green boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-461.ts"], "Build 461 fixed-denominator evidence quality, missing results and no false certification"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-460.ts"], "Build 460 cross-release regression with role/device, missing evidence and honest denominators"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-459.ts"], "Build 459 multi-role session evidence and permission-boundary checks"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-458.ts"], "Build 458 owner-only journey evidence, idempotency and no-fabricated-proof checks"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-457.ts"], "Build 457 historical recurrence and recommendation boundaries"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-456.ts"], "Build 456 incident intelligence dedup, RLS and recovery evidence"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "tsx", "scripts/verify-build-455.ts"], "Build 455 durable exception and recovery verification"],
    ["node", ["apps/web/scripts/verify-build454.mjs"], "Build 454 owner exception and recovery safety policy"],
    ["pnpm", ["lint"], "workspace lint"],
    ["pnpm", ["--filter", "@rosevear/ai-data-connector-sdk", "build"], "connector SDK build + tests"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "ci:spine"], "current integration spine"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "exec", "node", "--import", "tsx", "scripts/verify-ql337-comms-broker.ts"], "QL-337 Comms broker contract and no-delivery gate"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "ci:db-core"], "core database + integration schema"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "build"], "production-equivalent web build"],
    ...(process.env.GITHUB_ACTIONS==="true"?[["pnpm",["--filter","@rosevear/ai-data-web","exec","node","scripts/ci-owner-journey.cjs"],"Build 527/528 isolated browser journey"]]:[])
  ],
  legacy: [
    ["pnpm", ["--filter", "@rosevear/ai-data-connector-sdk", "build"], "connector SDK build + tests before standalone historical audit"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "test"], "historical application verifier audit"],
    ["pnpm", ["--filter", "@rosevear/ai-data-web", "db:verify"], "historical database verifier audit"]
  ]
};

const started = Date.now();
const results = [];

for (const [command, args, label] of suites[suite]) {
  const commandStarted = Date.now();
  console.log("\n[ci-suite] " + label);
  const result = spawnSync(command, args, {
    cwd: process.cwd(),
    env: process.env,
    stdio: "inherit",
    shell: process.platform === "win32"
  });
  const durationMs = Date.now() - commandStarted;
  const exitCode = result.status ?? 1;
  results.push({ label, command: [command, ...args].join(" "), durationMs, exitCode });
  if (exitCode !== 0) {
    await persist(false);
    process.exit(exitCode);
  }
}

await persist(true);

async function persist(passed) {
  const durationMs = Date.now() - started;
  const metrics = {
    schema: "rosevear.ai-data-platform.ci-suite.v1",
    suite,
    passed,
    durationMs,
    commandCount: results.length,
    recordedAt: new Date().toISOString(),
    results
  };

  const directory = path.resolve(process.cwd(), ".ci-metrics");
  await mkdir(directory, { recursive: true });
  await writeFile(
    path.join(directory, suite + ".json"),
    JSON.stringify(metrics, null, 2) + "\n",
    "utf8"
  );

  console.log(
    "\n[ci-suite] " +
      suite +
      " " +
      (passed ? "PASSED" : "FAILED") +
      " in " +
      Math.round(durationMs / 1000) +
      "s across " +
      results.length +
      " grouped commands."
  );

  if (process.env.GITHUB_STEP_SUMMARY) {
    const rows = results
      .map(
        (entry) =>
          "| " +
          entry.label +
          " | " +
          Math.round(entry.durationMs / 1000) +
          "s | " +
          (entry.exitCode === 0 ? "PASS" : "FAIL") +
          " |"
      )
      .join("\n");
    await appendFile(
      process.env.GITHUB_STEP_SUMMARY,
      [
        "## CI suite: " + suite,
        "",
        "- Result: **" + (passed ? "PASS" : "FAIL") + "**",
        "- Grouped commands: **" + results.length + "**",
        "- Duration: **" + Math.round(durationMs / 1000) + "s**",
        "",
        "| Group | Duration | Result |",
        "| --- | ---: | --- |",
        rows,
        ""
      ].join("\n"),
      "utf8"
    );
  }
}
