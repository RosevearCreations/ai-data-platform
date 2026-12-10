import assert from "node:assert/strict";
import {searchKnowledgePassages} from "../lib/build501-knowledge-passages";
const docs={backup:{title:"Backup operations",summary:"Verify backup integrity.",steps:["Restore to isolated staging.","Record recovery time."],notes:["Never replace production data."]},other:{title:"Payments",summary:"Review invoices."}};
const result=searchKnowledgePassages("restore staging",docs);
assert.equal(result.length,1);assert.equal(result[0]?.excerpt,"Restore to isolated staging.");assert.equal(result[0]?.href,"/help#backup");assert.equal(result[0]?.section,"steps");assert.equal(result[0]?.index,1);
assert.equal(searchKnowledgePassages("backup recovery",docs)[0]?.excerpt,"Record recovery time.");
assert.equal(searchKnowledgePassages("nonexistent",docs).length,0);assert.equal(searchKnowledgePassages("",docs).length,0);
assert.equal(searchKnowledgePassages("backup",docs,1).length,1);
console.log("Build 501 source-grounded document passage retrieval: PASS");
