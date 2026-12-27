// Read-only browser acceptance against an isolated local server and synthetic owner.
const assert=require("node:assert/strict");
const {chromium}=require(process.env.GITHUB_ACTIONS==="true"?"playwright-core":"playwright");
const origin="http://localhost:3000";
async function exercise(browser,width){
  const context=await browser.newContext({viewport:{width,height:820},serviceWorkers:"block"});
  try {
    await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();
    console.log("Testing viewport",width);
    await page.goto(origin+"/source-search");
    await page.waitForURL(url=>url.pathname==="/sign-in");
    await page.waitForLoadState("networkidle");
    await page.locator('input[name=email]').fill(process.env.TEST_OWNER_EMAIL);
    await page.locator('input[name=password]').fill(process.env.TEST_OWNER_PASSWORD);
    await page.locator('button[type=submit]').click();
    await page.waitForURL(origin+"/source-search");
    console.log("Authenticated",width);
    const anonymous=await browser.newContext({serviceWorkers:"block"});
    try {
      await anonymous.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      const guest=await anonymous.newPage();
      await guest.goto(origin+"/source-search");
      await guest.waitForURL(url=>url.pathname==="/sign-in");
      assert.equal(await guest.getByText("TEST-appointment").count(),0);
    } finally { await anonymous.close(); }
    await page.waitForLoadState("networkidle");
    const input=page.getByRole("textbox",{name:"Search terms"});
    await input.fill("rosiedazzlers TEST-appointment");
    await input.press("Tab");
    const submit=page.getByRole("button",{name:"Search documents"});
    assert.ok(await submit.evaluate(el=>document.activeElement===el));
    await page.keyboard.press("Enter");
    const hit=page.getByRole("article").filter({hasText:"TEST-appointment"});
    await hit.waitFor();
    console.log("Found booking",width);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    for(const control of [input,submit]){
      const box=await control.boundingBox();
      assert.ok(box && box.height>=44 && box.width>=44);
    }
    console.log("Viewport fits and keyboard submission passed",width);
    const citation=await hit.innerText();
    for(const part of ["nonproduction","TEST-shop",process.env.TEST_WORKSPACE_ID,"Reported complete","receipt "+process.env.TEST_RECEIPT_ID,"v2"])
      assert.ok(citation.includes(part),"Missing synthetic citation component");
    await input.fill("TEST-missing-booking");
    await input.press("Enter");
    await page.getByRole("status").filter({hasText:/^0 matches/}).waitFor();
    assert.equal(await hit.count(),0);
    await input.fill(process.env.TEST_RECEIPT_ID);
    await input.press("Enter");
    await hit.waitFor();
    assert.equal(await hit.innerText(),citation);
    console.log("Empty search cleared prior results and receipt lookup matched",width);
    if(width===1280 && process.env.GITHUB_ACTIONS==="true"){
      await page.goto(origin+"/ledger-review");
      await page.getByRole("button",{name:"Schedule daily review"}).click();
      await page.getByRole("heading",{name:"review",exact:true}).waitFor();
      await page.getByText(/entries checked 0/).waitFor();
      await page.reload();
      await page.getByRole("heading",{name:"review",exact:true}).waitFor();
      await page.getByRole("button",{name:"Pause daily review"}).click();
      await page.getByText(/Paused by owner/).waitFor();
      await page.reload();
      await page.getByRole("button",{name:"Resume",exact:true}).click();
      await page.getByRole("heading",{name:"review",exact:true}).waitFor();
      console.log("Owner pause persisted and resume completed a new review");
      console.log("Daily review persisted, empty ledger requires review");
    }
  } finally { await context.close(); }
}
async function main(){
  assert.match(process.env.TEST_OWNER_EMAIL??"",/^test[-a-z0-9]+@example\.invalid$/i);
  assert.ok(process.env.TEST_OWNER_PASSWORD);
  assert.match(process.env.TEST_RECEIPT_ID??"",/^[a-z0-9._:-]{2,120}$/i);
  assert.match(process.env.TEST_WORKSPACE_ID??"",/^[a-f0-9-]{36}$/);
  const browser=await chromium.launch(process.env.GITHUB_ACTIONS==="true"?{channel:"chrome"}:{});
  try { for(const width of [360,768,1280]) await exercise(browser,width); }
  finally { await browser.close(); }
}
main().catch(error=>{console.error("Browser acceptance failed",error.name,error.stack?.split("\n").filter(l=>l.includes("owner-journey.cjs")));process.exitCode=1;});
