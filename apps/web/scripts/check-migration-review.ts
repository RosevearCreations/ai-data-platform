import assert from "node:assert/strict";
import {reviewMigrations} from "../lib/release-migration-review";
const files=["003.sql","002.sql","001.sql","README.md"];
assert.equal(reviewMigrations(files,["002.sql","003.sql","001.sql"]).status,"MATCH");
assert.equal(reviewMigrations(files,[]).status,"EMPTY_HISTORY");
assert.equal(reviewMigrations(files,["001.sql","002.sql"]).status,"PENDING_MIGRATIONS");
for(const applied of [["001.sql","003.sql"],["002.sql","003.sql"],["001.sql","001.sql"],["001.sql","002.sql","other.sql"]])
  assert.equal(reviewMigrations(files,applied).status,"REVIEW_HISTORY");
assert.throws(()=>reviewMigrations(["README.md"],[]));
assert.throws(()=>reviewMigrations(["001.sql","001.sql"],[]));
console.log("Release migration review: exact match, pending, empty, missing, duplicate and unexpected entries passed");
