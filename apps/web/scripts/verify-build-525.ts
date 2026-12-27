import assert from "node:assert/strict";
import {nextReview} from "../lib/build525-review";
const ok={rows:[{}],excluded:0,exceptions:0,windowTruncated:false};
assert.equal(nextReview(2,ok).attempts,0);
assert.equal(nextReview(0,ok).outcome,"clear");
for(const v of [{rows:[]},{excluded:1},{exceptions:1},{windowTruncated:true}])
  assert.equal(nextReview(0,{...ok,...v}).outcome,"review");
assert.equal(nextReview(0,null).minutes,5);
assert.equal(nextReview(1,null).minutes,30);
assert.equal(nextReview(2,null).outcome,"paused");
assert.throws(()=>nextReview(3,null));
