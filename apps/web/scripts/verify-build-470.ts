import assert from "node:assert/strict";
import { APPLICATION_NAVIGATION } from "../lib/application-navigation";
import { BUILD470_ARCHIVED_PATHS, splitNavigationItems, isNavigationPathActive } from "../lib/build470-navigation";
const all = APPLICATION_NAVIGATION.flatMap(group => group.items);
const defined = new Set(all.map(item => item.href));
assert.equal(defined.size, all.length, "Navigation must retain unique routes");
assert.equal(BUILD470_ARCHIVED_PATHS.length, new Set(BUILD470_ARCHIVED_PATHS).size, "Archive must not duplicate paths");
for (const href of BUILD470_ARCHIVED_PATHS) {
 assert.ok(defined.has(href), "Historical path must still exist: " + href);
 assert.notEqual(href, "/", "Primary operator home stays current");
}
let historical = 0;
for (const group of APPLICATION_NAVIGATION) {
 const { current, historical: previous } = splitNavigationItems(group.items);
 assert.equal(current.length + previous.length, group.items.length, "No route may be removed");
 historical += previous.length;
 for (const item of previous) assert.ok(isNavigationPathActive(item.href + "/details", item.href));
}
assert.equal(historical, BUILD470_ARCHIVED_PATHS.length);
for (const required of ["/", "/master-suite", "/app-connections", "/integration-health", "/comms-complementary-plane", "/master-security-certification"]) {
 assert.ok(defined.has(required), "Operational route remains present: " + required);
 assert.ok(APPLICATION_NAVIGATION.some(group => splitNavigationItems(group.items).current.some(item => item.href === required)),
  "Operational route must remain in primary navigation: " + required);
}
console.log("Build 470: validated " + all.length + " preserved routes, " + historical + " grouped historical routes and primary master links.");
