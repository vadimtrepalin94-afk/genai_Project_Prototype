import fs from "node:fs/promises";
import assert from "node:assert/strict";
import {chromium} from "playwright-core";
const evidenceSource=JSON.parse(await fs.readFile("docs/evidence/requirement-training-final.json","utf8"));
const output={executedAt:new Date().toISOString(),method:"Actual Chromium interface with analysis HTTP response explicitly replayed from prior actual live-model evidence. No new live-model call and no authentication in these guest UI checks.",analysisReplay:"docs/evidence/requirement-training-final.json",cases:[]};
const browser=await chromium.launch({executablePath:"/repl/tools/bin/chromium",args:["--no-sandbox"]});
const page=await browser.newPage();const base=`https://${process.env.REPLIT_DEV_DOMAIN}`;
page.setDefaultTimeout(20000);
const v=id=>page.getByTestId(id);
async function test(name,criterion,fn){const row={test:name,successCriterion:criterion,result:"Not run"};output.cases.push(row);try{row.actual=await fn();row.result="Pass";}catch(e){row.actual={error:String(e.message??e)};row.result="Fail";}await fs.writeFile("docs/evidence/requirement-training-browser.json",JSON.stringify(output,null,2)+"\n");}
try{
  await page.route("**/api/analysis",r=>r.fulfill({status:200,contentType:"application/json",body:JSON.stringify(evidenceSource.analysis)}));
  await page.goto(base);
  await test("Long pasted posting retains exact text","Before submission limit: no clipping; actionable incomplete-analysis recovery; stays Step 1",async()=>{
    const long="Synthetic responsibility involving measurement and documentation. ".repeat(300);
    await v("input-job").fill(long);await v("input-skills").fill(evidenceSource.input.background);
    await v("checkbox-consent").check();await v("button-submit-target").click();
    assert.equal(await v("input-job").inputValue(),long);
    const msg=await page.getByText(/full posting exceeds/).innerText();assert.match(msg,/No text was truncated/);
    return {retainedCharacters:long.length,message:msg,step:1};
  });
  await test("Grouped complete review and authoritative correction","Five groups, 15 records, reviewed counts, omitted no-experience enters local plan; known record stays outside deficits",async()=>{
    await v("input-job").fill(evidenceSource.input.job);await v("button-submit-target").click();
    await v("text-role-summary").waitFor();
    assert.equal(await page.locator('[data-testid^="card-finding-"]').count(),15);
    assert.equal(await page.locator('[data-testid^="group-category-"]').count(),5);
    const known=evidenceSource.analysis.skills.find(f=>/spectroscop/i.test(f.name)&&!/ellipsometr/i.test(f.name));
    const omitted=evidenceSource.analysis.skills.find(f=>/\bSQL\b/i.test(f.name));
    assert(known&&omitted);
    await v(`radio-experience-${known.id}-proficient`).check();
    await v(`radio-experience-${omitted.id}-none`).check();
    while(await page.locator('[data-testid^="button-confirm-"]:visible').count())await page.locator('[data-testid^="button-confirm-"]:visible').first().click();
    const coverage=await v("text-reviewed-count").innerText();assert.match(coverage,/15 of 15/);
    await page.screenshot({path:"docs/evidence/requirement-training-grouped-review.jpg",fullPage:true});
    await v("button-generate-plan").click();await v("panel-plan").waitFor();
    assert(await v(`plan-learning-${omitted.id}`).isVisible());
    assert.equal(await v(`plan-learning-${known.id}`).count(),0);
    assert(await v(`plan-strength-${known.id}`).isVisible());
    await v("button-back-2").click();
    assert(await v(`card-finding-${known.id}`).count());
    await page.setViewportSize({width:390,height:844});
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);assert.equal(overflow,false);
    await page.screenshot({path:"docs/evidence/requirement-training-review-mobile.jpg",fullPage:true});
    return {groups:5,records:15,coverage,knownRecordRetained:true,knownExcludedFromDeficits:true,confirmedOmissionInPlan:true,mobileOverflow:overflow};
  });
}finally{await browser.close();}
