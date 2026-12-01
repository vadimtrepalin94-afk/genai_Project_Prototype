/** Real managed-AI/API/Clerk/PostgreSQL evaluation with synthetic sources only.
 * Browser interactions are separately named. No cookies, tickets or keys retained.
 */
import fs from "node:fs/promises";
import path from "node:path";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { randomUUID, createHash } from "node:crypto";
import { chromium } from "playwright-core";
const reqAPI=createRequire(path.resolve("artifacts/api-server/package.json"));
const reqDB=createRequire(path.resolve("lib/db/package.json"));
const {clerkClient}=reqAPI("@clerk/express");
const {Pool}=reqDB("pg");
const pool=new Pool({connectionString:process.env.DATABASE_URL});
const base=`https://${process.env.REPLIT_DEV_DOMAIN}`;
const output=process.env.TRAINING_EVIDENCE ?? "docs/evidence/requirement-training-live.json";
const jobText=`Fictional role: Optical Process Development Engineer at Synthetic Photonics.
Required responsibilities:
Develop Python instrument-control routines.
Acquire spectroscopy measurements.
Align optical systems.
Use statistical process control to monitor repeatability.
Perform gauge repeatability and reproducibility studies.
Maintain calibration records.
Investigate root causes of unusual measurements.
Design experiments to compare process factors.
Query measurement records with SQL.
Version-control scripts with Git.
Write technical investigation reports.
Collaborate with manufacturing engineers.
Apply laboratory chemical safety procedures.
Develop Python instrument-control routines.
Preferred: use spectroscopic ellipsometry.
Eligibility: a degree in chemistry, physics or engineering.`;
const background="Synthetic final-year chemistry PhD with hands-on spectroscopy and optical alignment experience. I design experiments and analyze laboratory data. I have not stated experience with the other listed skills. I have no formal statistical process control training.";
const seedPatterns=[/python.*instrument|instrument.*python/i,/spectroscop.*(?:measurement|acqui)|(?:measurement|acqui).*spectroscop/i,/align/i,/statistical process|control chart|SPC/i,/gauge|gage|reproducib/i,/calibration/i,/root.cause/i,/design.*experiment|experiment.*design/i,/\bSQL\b/i,/\bGit\b|version.control/i,/report|technical.*writ/i,/collaborat/i,/safety/i,/ellipsometr/i];
const evidence={executedAt:new Date().toISOString(),method:"Live managed OpenAI; actual API calls using real Clerk ticket-authenticated cookie sessions and PostgreSQL. Named browser checks use Chromium. Private synthetic answer keys read only inside runner to exercise grading, not learner knowledge.",input:{job:jobText,background},criteriaDocument:"docs/requirement-training-revision.md",cases:[]};
const browser=await chromium.launch({executablePath:"/repl/tools/bin/chromium",args:["--no-sandbox"]});
const users=[],contexts=[],jobs=[];
let job,page,context;
const save=()=>fs.writeFile(output,JSON.stringify(evidence,null,2)+"\n");
const hash=v=>createHash("sha256").update(JSON.stringify(v)).digest("hex");
async function test(name,method,criterion,fn) {
  const row={test:name,method,successCriterion:criterion,result:"Not run"};evidence.cases.push(row);
  try {row.actual=await fn();row.result="Pass";console.log("PASS",name);}
  catch(e){row.actual={error:String(e.message??e)};row.result="Fail";console.log("FAIL",name,row.actual.error);}
  await save();return row.result==="Pass";
}
async function fetchAPI(route,method="GET",data) {
  const r=await context.request.fetch(base+"/api"+route,{method,data,timeout:300000});
  return {status:r.status(),body:r.status()===204?null:await r.json()};
}
async function mutate(route,data={}) {
  const r=await fetchAPI(`/learning/jobs/${job.id}${route}`,"POST",{expectedRevision:job.revision,...data});
  assert.equal(r.status,200,JSON.stringify(r.body));job=r.body;evidence.lastObservedJob=job;await save();return job;
}
async function rawModule(id) {
  const row=await pool.query("SELECT payload FROM learning_jobs WHERE id=$1",[job.id]);
  return row.rows[0].payload.plans.flatMap(p=>p.modules).find(m=>m.id===id);
}
async function login(user) {
  const c=await browser.newContext();contexts.push(c);const p=await c.newPage();p.setDefaultTimeout(20000);
  await p.goto(base);await p.waitForFunction(()=>!!window.Clerk?.loaded,{timeout:60000});
  const ticket=await clerkClient.signInTokens.createSignInToken({userId:user,expiresInSeconds:120});
  await p.evaluate(async t=>{const r=await window.Clerk.client.signIn.create({strategy:"ticket",ticket:t});await window.Clerk.setActive({session:r.createdSessionId});},ticket.token);
  return {c,p};
}
try {
  context=await browser.newContext();contexts.push(context);page=await context.newPage();
  await test("Long posting limit","actual API, no provider call expected","Explicit limit, no truncated success; actionable continuation",async()=>{
    const r=await fetchAPI("/analysis","POST",{job:jobText.repeat(20),background,mode:"live",consent:true});
    assert.equal(r.status,400);assert.match(r.body.error,/not.*truncat|silently truncated/i);return r;
  });
  const inventoryOK=await test("Fourteen competencies with subset background","actual live model API","All 14 seeded skills represented, >=3 groups, traceable, omissions unknown, duplicate Python consolidated",async()=>{
    const replay=process.env.TRAINING_ANALYSIS;
    const r=replay ? {status:200,body:JSON.parse(await fs.readFile(replay,"utf8")).analysis} : await fetchAPI("/analysis","POST",{job:jobText,background,mode:"live",consent:true});
    if(replay)evidence.analysisReplay={file:replay,note:"Analysis fixture replay ONLY, from the prior actual live run. All authentication, plan/section generation and assessment are real in this run."};
    assert.equal(r.status,200,JSON.stringify(r.body));
    evidence.analysis=r.body;
    const f=r.body.skills;const missing=seedPatterns.map((p,i)=>({i,found:f.some(s=>p.test(s.name+" "+s.jobQuote))})).filter(x=>!x.found);
    evidence.coverage={seeded:14,missing,groups:[...new Set(f.map(s=>s.category))],returned:f.length};
    assert.equal(missing.length,0,"Missing seeded competencies");
    assert(evidence.coverage.groups.length>=3 && evidence.coverage.groups.length<=6,"Categories do not meaningfully group requirements");
    assert(f.every(s=>jobText.includes(s.jobQuote)),"Untraceable requirement");
    assert(f.filter(s=>/python/i.test(s.name)&&/instrument/i.test(s.name)).length===1,"Duplicate Python requirement");
    assert(f.filter(s=>!s.backgroundQuote).every(s=>s.status==="unknown"),"Omission treated as deficit");
    assert(f.some(s=>s.requirementType==="eligibility"));
    return evidence.coverage;
  });
  if(!inventoryOK) throw Error("Inventory dependency failed; later generation not executed");
  const user=await clerkClient.users.createUser({emailAddress:[`synthetic-training-${randomUUID()}@example.com`],skipPasswordRequirement:true,firstName:"Synthetic",lastName:"Training"});
  users.push(user.id);({c:context,p:page}=await login(user.id));
  const corrections=Object.fromEntries(evidence.analysis.skills.map(f=>[f.id,{status:f.requirementType==="eligibility"?"unsure":f.status==="demonstrated"||f.status==="transferable"?"have_experience":"needs_learning",experience:f.requirementType==="eligibility"?"unconfirmed":f.status==="demonstrated"||f.status==="transferable"?"proficient":"none",level:/python/i.test(f.name)?"intermediate":"beginner",addedExperience:"Synthetic learner confirmation for evaluation.",reviewed:true}]));
  let selected;
  await test("Correction, save, retained backlog","real Clerk/API/PostgreSQL/live AI plan","Known records retained outside deficits, eligibility excluded, all unused needs backlog, selected intermediate/beginner levels authoritative",async()=>{
    const r=await fetchAPI("/learning/jobs","POST",{role:"Synthetic Optical Engineer",company:"Synthetic Photonics",consent:true,snapshot:{job:jobText,background,mode:"live",analysis:evidence.analysis,corrections,practice:{}}});
    assert.equal(r.status,201,JSON.stringify(r.body));job=r.body;jobs.push(job.id);
    const needs=job.snapshot.analysis.skills.filter(f=>corrections[f.id].status==="needs_learning");
    const python=needs.find(f=>/python/i.test(f.name));const spc=needs.find(f=>/statistical process|SPC|control chart/i.test(f.name));assert(python&&spc);
    selected=[python.id,spc.id];
    await mutate("/plan",{regenerate:false,acknowledgeReset:false,skillIds:selected});
    const p=job.plans.at(-1);assert(p.modules.length>=1);
    assert(p.modules.every(m=>m.skillIds.every(id=>selected.includes(id))));
    assert(needs.every(f=>p.modules.some(m=>m.skillIds.includes(f.id))||p.backlog.includes(f.id)));
    assert.equal(job.snapshot.analysis.skills.length,evidence.analysis.skills.length);
    evidence.plan=p;return {modules:p.modules.map(m=>({id:m.id,title:m.title,level:m.level,objectives:m.objectives})),backlogCount:p.backlog.length,knownRecordsRetained:true};
  });
  if(!job?.plans.length) throw Error("Plan unavailable");
  for(const moduleInitial of job.plans.at(-1).modules) {
    const mid=moduleInitial.id;
    await test(`${moduleInitial.level} progressive module`,"actual live model outline/sections + separate live quality review; actual API assessment","3–5 substantive sections where justified; varied answerable activities; wrong/hint/retry; partial before full; stable reopen",async()=>{
      await mutate(`/modules/${mid}/generate`,{regenerate:false,acknowledgeReset:false});
      let m=job.plans.at(-1).modules.find(m=>m.id===mid);
      assert(m.outline?.length>=2);const outline=m.outline;
      const orderHash=hash(m.content.exercises);
      const initialCount=m.content.exercises.length;
      let usedWrong=false;
      for(let si=0;si<outline.length;si++) {
        if(si>0) await mutate(`/modules/${mid}/generate`,{regenerate:false,acknowledgeReset:false,sectionId:outline[si].id});
        let raw=await rawModule(mid);
        const ids=raw.content.sections.find(s=>s.id===outline[si].id).exerciseIds;
        for(const eid of ids) {
          const e=raw.content.exercises.find(e=>e.id===eid);
          let answer=e.interaction==="sequencing"?{responseText:e.correctOrder.join(",")}:e.interaction==="short_explanation"?{responseText:e.requiredTerms.map(g=>g[0]).join(" ")}:{choiceId:e.correctChoiceId};
          if(!usedWrong && e.interaction==="single_choice") {
            await mutate(`/modules/${mid}/events`,{action:"answer",exerciseId:eid,choiceId:e.choices.find(c=>c.id!==e.correctChoiceId).id});
            await mutate(`/modules/${mid}/events`,{action:"hint",exerciseId:eid});usedWrong=true;
          }
          await mutate(`/modules/${mid}/events`,{action:"answer",exerciseId:eid,...answer});
        }
        m=job.plans.at(-1).modules.find(m=>m.id===mid);
        if(si<outline.length-1)assert.equal(m.progress.completed,false,"Premature completion");
      }
      m=job.plans.at(-1).modules.find(m=>m.id===mid);
      assert.equal(m.progress.completed,true);assert.equal(hash(m.content.exercises.slice(0,initialCount)),orderHash);
      const r=await fetchAPI(`/learning/jobs/${job.id}`);assert.equal(r.status,200);assert.equal(hash(r.body.plans.at(-1).modules.find(m=>m.id===mid)),hash(m));
      const types=[...new Set(m.content.exercises.map(e=>e.interaction))];assert(types.length>=2,"Activity variety missing");
      const metrics=Object.values(m.progress.exercises);
      if(usedWrong)assert(metrics.some(s=>s.firstAttemptCorrect===false&&s.correct&&s.hintsUsed>0&&s.attempts===2));
      evidence.generatedModules??=[];evidence.generatedModules.push(m);
      return {level:m.level,sectionCount:m.outline.length,activityCount:m.content.exercises.length,interactionTypes:types,wrongHintRetry:usedWrong,completed:m.progress.completed,persistedHash:hash(m),initialOrderHash:orderHash};
    });
  }
  await test("Browser summary and independent session resume","actual Chromium, actual Clerk second cookie session","Dedicated summary visible, full vs partial correct, saved content identical, 390px no overflow",async()=>{
    await page.goto(`${base}/jobs/${job.id}?view=summary`);
    await page.getByTestId("tab-summary").waitFor();
    await page.getByTestId("tab-summary").click();
    await page.screenshot({path:output.replace(/\.json$/,"")+"-summary.jpg",fullPage:true});
    const text=await page.locator("body").innerText();assert.match(text,/summary/i);assert.match(text,/first try/i);
    const other=await login(user.id);const rr=await other.c.request.get(base+`/api/learning/jobs/${job.id}`);assert.equal(rr.status(),200);assert.equal(hash((await rr.json()).plans),hash(job.plans));
    await page.setViewportSize({width:390,height:844});
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);assert.equal(overflow,false);
    await page.screenshot({path:output.replace(/\.json$/,"")+"-mobile.jpg",fullPage:true});
    return {summaryVisible:true,independentSessionSameContent:true,mobileOverflow:overflow};
  });
  await test("Known correction invalidates deficits without deleting review record","actual authenticated API/PostgreSQL","Known skill retained, plan exclusion and previous content preserved",async()=>{
    const before=job.plans.map(p=>hash(p));
    const snap=structuredClone(job.snapshot);const id=selected[0];snap.corrections[id]={...snap.corrections[id],status:"have_experience",experience:"proficient"};
    const r=await fetchAPI(`/learning/jobs/${job.id}`,"PUT",{expectedRevision:job.revision,role:job.role,company:job.company,snapshot:snap,consent:true});
    assert.equal(r.status,200);job=r.body;
    assert(job.snapshot.analysis.skills.some(f=>f.id===id));
    assert.deepEqual(job.plans.map(p=>hash(p)),before);
    await mutate("/plan",{regenerate:false,acknowledgeReset:false});
    assert(job.plans.at(-1).modules.every(m=>!m.skillIds.includes(id)));
    return {knownRecordRetained:true,priorPlansUnchanged:true,knownExcluded:true};
  });
  await test("Older shallow lesson remains untouched on reopen","actual DB-seeded synthetic legacy fixture, genuine API/browser; NOT historical user data or newly generated content","No automatic conversion, exact content/progress stable, explicit replacement control",async()=>{
    const raw=await pool.query("SELECT payload FROM learning_jobs WHERE id=$1",[job.id]);
    const payload=raw.rows[0].payload;
    const oldPlan=structuredClone(payload.plans[0]);oldPlan.id="synthetic-legacy-plan";
    oldPlan.modules=[structuredClone(oldPlan.modules[0])];const legacy=oldPlan.modules[0];legacy.id="synthetic-legacy-module";
    delete legacy.outline;delete legacy.content.sections;
    legacy.content.exercises=legacy.content.exercises.slice(0,2);
    legacy.progress.completed=true;legacy.progress.exercises=Object.fromEntries(legacy.content.exercises.map(e=>[e.id,{attempts:2,correct:true,hintsUsed:1,feedback:"Synthetic legacy completed practice."}]));
    oldPlan.sourceRevision=job.sourceRevision;payload.plans.push(oldPlan);payload.lastModuleId=legacy.id;
    await pool.query("UPDATE learning_jobs SET payload=$1, revision=revision+1 WHERE id=$2",[payload,job.id]);
    const rr=await fetchAPI(`/learning/jobs/${job.id}`);assert.equal(rr.status,200);job=rr.body;
    assert.equal(job.plans.at(-1).modules[0].content.explanation,legacy.content.explanation);
    assert.deepEqual(job.plans.at(-1).modules[0].progress,legacy.progress);
    await page.goto(`${base}/jobs/${job.id}`);
    await page.getByTestId(`tab-lesson-${legacy.id}`).click();
    await page.getByTestId("text-legacy-lesson").waitFor();
    assert(await page.getByTestId("button-regenerate-progressive").isVisible());
    const after=await fetchAPI(`/learning/jobs/${job.id}`);assert.equal(hash(after.body.plans.at(-1).modules[0]),hash(job.plans.at(-1).modules[0]));
    return {explicitSyntheticLegacySeed:true,contentAndAttemptsUnchanged:true,explicitRegenerationAvailable:true};
  });
} catch(e){evidence.blocker=String(e.message??e);console.log("STOP",evidence.blocker);}
finally {
  evidence.cleanup={jobsRemoved:0,accountsRemoved:0,failures:[]};
  for(const id of jobs){try{const r=await pool.query("DELETE FROM learning_jobs WHERE id=$1",[id]);evidence.cleanup.jobsRemoved+=r.rowCount;}catch{evidence.cleanup.failures.push("synthetic job cleanup");}}
  for(const id of users){try{await clerkClient.users.deleteUser(id);evidence.cleanup.accountsRemoved++;}catch{evidence.cleanup.failures.push("synthetic identity cleanup");}}
  for(const c of contexts)await c.close();await browser.close();await pool.end();await save();
}
