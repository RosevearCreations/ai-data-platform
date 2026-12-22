// Read-only browser acceptance against an isolated local server and synthetic owner.
const assert=require("node:assert/strict");
const {chromium}=require("playwright");
const origin="http://localhost:3000";
async function exercise(browser,width){
  const context=await browser.newContext({viewport:{width,height:820},serviceWorkers:"block"});
  try {
    await context.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
    const page=await context.newPage();
    await page.goto(origin+"/source-search");
    await page.waitForURL(url=>url.pathname==="/sign-in");
    await page.locator('input[name=email]').fill(process.env.TEST_OWNER_EMAIL);
    await page.locator('input[name=password]').fill(process.env.TEST_OWNER_PASSWORD);
    await page.locator('button[type=submit]').click();
    await page.waitForURL(origin+"/source-search");
    const anonymous=await browser.newContext({serviceWorkers:"block"});
    try {
      await anonymous.route("**/*",route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
      const guest=await anonymous.newPage();
      await guest.goto(origin+"/source-search");
      await guest.waitForURL(url=>url.pathname==="/sign-in");
      assert.equal(await guest.getByText("TEST-appointment").count(),0);
    } finally { await anonymous.close(); }
    const input=page.getByRole("textbox",{name:"Search terms"});
    await input.fill("rosiedazzlers TEST-appointment");
    await input.press("Tab");
    const submit=page.getByRole("button",{name:"Search documents"});
    assert.ok(await submit.evaluate(el=>document.activeElement===el));
    await page.keyboard.press("Enter");
    const hit=page.getByRole("article").filter({hasText:"TEST-appointment"});
    await hit.waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
    for(const control of [input,submit]){
      const box=await control.boundingBox();
      assert.ok(box && box.height>=44 && box.width>=44);
    }
    const citation=await hit.innerText();
    for(const part of ["nonproduction","TEST-shop","TEST-workspace","Reported complete","receipt "+process.env.TEST_RECEIPT_ID,"v2"])
      assert.ok(citation.includes(part),"Missing synthetic citation component");
  } finally { await context.close(); }
}
async function main(){
  assert.match(process.env.TEST_OWNER_EMAIL??"",/^test[-a-z0-9]+@example\.invalid$/i);
  assert.ok(process.env.TEST_OWNER_PASSWORD);
  assert.match(process.env.TEST_RECEIPT_ID??"",/^[a-z0-9._:-]{2,120}$/i);
  const browser=await chromium.launch();
  try { for(const width of [360,768,1280]) await exercise(browser,width); }
  finally { await browser.close(); }
}
main().catch(()=>{console.error("Browser acceptance failed or prerequisites absent");process.exitCode=1;});
