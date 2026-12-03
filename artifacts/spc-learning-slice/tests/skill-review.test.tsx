import { afterAll, afterEach, describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createReviewScope, shortlistLimit, confirmGroup, groupConflict } from "../src/lib/review-inventory";
import { initialCorrections, buildLearningPlan } from "../src/lib/learning-plan";
import { SpcSlice } from "../src/components/spc-slice";
import { validateSnapshot, isReviewExtension, freshProgress, sourceHash } from "../../api-server/src/lib/learning/domain";
import { learningNeeds, generatePlan, extendReviewBacklog } from "../../api-server/src/lib/learning/generation";
import type { SkillAnalysis, ReviewedSnapshot } from "@workspace/api-client-react";
vi.mock("@workspace/api-client-react", () => ({
  useGetAnalysisStatus: () => ({ data: { configured: true } }), analyzeSkills: vi.fn(),
}));
const core = ["statistical process control", "python instrument control", "python data fitting", "optical alignment", "laser safety", "scpi command use", "data acquisition", "calibration traceability", "measurement uncertainty estimation", "technical report writing", "cross functional communication", "specification interpretation", "vacuum-system troubleshooting", "experimental design", "thin-film deposition", "electrochemistry", "chromatography", "project planning", "root cause investigation", "measurement documentation"];
const preferred = ["spectroscopic ellipsometry", "matlab", "labview", "sql", "git", "machine learning", "raman spectroscopy", "scanning electron microscopy", "transmission electron microscopy", "atomic force microscopy", "cleanroom safety", "solidworks", "presentation", "stakeholder management"];
const coreDuplicates = ["spc", "instrument control in python", "curve fitting with python", "alignment of optical systems", "laser safety procedures", "scpi commands", "daq", "traceable calibration", "estimating measurement uncertainty", "writing technical reports"];
const preferredDuplicates = ["ellipsometric spectroscopy", "matlab programming", "labview programming", "structured query language", "git version control", "ml", "raman spectroscopic measurements"];
function fixture(required: string[], pref: string[] = []): ReviewedSnapshot {
  const job = `Fictional engineering role. Required: ${required.join("; ")}.${pref.length ? ` Preferred: ${pref.join("; ")}.` : ""}`;
  const analysis: SkillAnalysis = { source: "live", model: "DETERMINISTIC SYNTHETIC FIXTURE — NOT LIVE AI", roleSummary: "Synthetic role", notes: [],
    skills: [...required, ...pref].map((name, i) => ({id:`requirement-${i+1}`, name, importance:i<required.length?"required":"preferred", basis:"explicit",requirementType:"skill",status:"unknown",jobQuote:name,backgroundQuote:"",rationale:"Requested in this fictional posting.",clarification:"Please confirm your experience.",beginnerObjectives:["Explain the foundational concept."],intermediateObjectives:["Apply this concept to supplied evidence."],nextSteps:["Read an introduction and try a synthetic example."],activity:"recommendation_only"})) };
  return {job,background:"Final-year PhD with spectroscopy experience; other experience not specified.",analysis,mode:"live",corrections:initialCorrections(analysis),practice:{step:2},reviewScope:createReviewScope(analysis,job)};
}
const fiftyOne=()=>fixture([...core,...coreDuplicates],[...preferred,...preferredDuplicates]);
const record: Record<string,unknown> = {method:"Vitest logic/React DOM; deterministic synthetic fixtures; mocked AI plan only; no live model/auth/browser in these checks",criteriaEstablishedBeforeRun:new Date().toISOString(),criteria:["Correct per-category ceil/caps including empty categories","51 source entries deduplicated without loss; all deferred reachable","Unknown omissions never gaps; distinct near-related capabilities remain distinct","Reviewed-only plans and additive backlog preserve prior decisions/content/progress","Legacy full inventory and source-change invalidation remain valid"],checks:[]};
afterEach(cleanup);
afterAll(()=>{
 const dir=resolve(process.cwd(),"../../generated-artifacts/skill-review");mkdirSync(dir,{recursive:true});
 writeFileSync(resolve(dir,"logic-results.json"),JSON.stringify({...record,finishedAt:new Date().toISOString(),synthetic51:fiftyOne()},null,2));
});
describe("prioritized review",()=>{
 it.each([[8,5,5,2],[30,21,10,6],[1,0,1,0],[0,0,0,0],[0,4,0,2]])("per-category counts %i/%i", (c,p,ec,ep)=>{
   const s=fixture(Array.from({length:c},(_,i)=>`distinct core ${i}`),Array.from({length:p},(_,i)=>`distinct preferred ${i}`)).reviewScope!;
   expect(s.selectedIds.filter(id=>s.groups.find(g=>g.id===id)?.bucket==="core")).toHaveLength(ec);
   expect(s.selectedIds.filter(id=>s.groups.find(g=>g.id===id)?.bucket==="preferred")).toHaveLength(ep);
   expect(shortlistLimit(0,"core")).toBe(0);
   (record.checks as unknown[]).push({case:"category counts",input:{c,p},actual:{ec,ep},result:"Pass"});
 });
 it("deduplicates 51 entries into 34, selects 15; every original reference reachable",()=>{
   const s=fiftyOne(),scope=s.reviewScope!;
   expect(s.analysis.skills).toHaveLength(51);expect(scope.groups).toHaveLength(34);
   expect(scope.selectedIds).toHaveLength(15);
   expect(scope.groups.flatMap(g=>g.memberIds).sort()).toEqual(s.analysis.skills.map(f=>f.id).sort());
   const ids=[...scope.selectedIds];while(ids.length<scope.groups.length)ids.push(...scope.groups.filter(g=>!ids.includes(g.id)).slice(0,6).map(g=>g.id));
   expect(new Set(ids).size).toBe(34);
   (record.checks as unknown[]).push({case:"51 fixture, not user input",beforeSourceEntries:51,distinct:34,initial:15,deferred:19,allReachable:true,result:"Pass"});
 });
 it("does not merge related but distinct capabilities or relabel unknown importance",()=>{
   const s=fixture(["Python data fitting","Python instrument control","SPC","specification interpretation","ambiguous method","implicit responsibility","degree"]);
   s.analysis.skills[4].importance="unclear";s.analysis.skills[5].importance="unclear";s.analysis.skills[5].basis="inferred";s.analysis.skills[6].requirementType="eligibility";
   const scope=createReviewScope(s.analysis,s.job);expect(scope.groups).toHaveLength(7);
   expect(scope.groups.find(g=>g.memberIds.includes("requirement-5"))?.bucket).toBe("unspecified");
   expect(scope.groups.find(g=>g.memberIds.includes("requirement-6"))?.bucket).toBe("core");
   expect(scope.groups.find(g=>g.memberIds.includes("requirement-7"))?.bucket).toBe("eligibility");
   expect(s.analysis.skills.every(f=>f.status==="unknown")).toBe(true);
 });
 it("prioritizes emphasis from the job, never background evidence",()=>{
   const s=fixture(["Peripheral topic","Central skill"]);
   s.job="Peripheral topic. Essential: Central skill.";
   s.analysis.skills[1].jobQuote="Essential: Central skill";
   s.analysis.skills[0].backgroundQuote="Lots of experience in Peripheral topic";
   expect(createReviewScope(s.analysis,s.job).groups[0].memberIds).toContain("requirement-2");
 });
 it("folds actual optical-response SPC paraphrases while keeping Python fitting and instrument control distinct",()=>{
   const s=fixture(["statistical process control","use statistical process control to monitor measurement repeatability","monitor measurement repeatability","Python data fitting","develop automated instrument-control routines in Python"]);
   s.analysis.skills[2].jobQuote="use statistical process control to monitor measurement repeatability";
   const scope=createReviewScope(s.analysis,s.job);expect(scope.groups).toHaveLength(3);
   expect(scope.groups.find(g=>g.memberIds.includes("requirement-1"))!.memberIds).toHaveLength(3);
   expect(scope.groups.flatMap(g=>g.memberIds)).toHaveLength(5);
 });
 it("preserves corrected members, suppresses conflicting deficits; partial plan has no unknown deficits",async()=>{
   const s=fixture(["SPC","statistical process control","Python control"]);
   const ids=s.reviewScope!.groups[0].memberIds;
   s.corrections[ids[0]]={...s.corrections[ids[0]],reviewed:true,experience:"proficient",status:"have_experience",addedExperience:"Prior explicit correction."};
   const old=structuredClone(s.corrections[ids[0]]);
   s.corrections[ids[1]]={...s.corrections[ids[1]],experience:"none",status:"needs_learning"};
   s.corrections=confirmGroup(s.corrections,ids,ids[1]);
   expect(s.corrections[ids[0]]).toEqual(old);expect(groupConflict(s.reviewScope!.groups[0],s.corrections)).toBe(true);
   expect(learningNeeds(s)).toHaveLength(0);
   const fresh=fiftyOne(),g=fresh.reviewScope!.groups[0],id=g.memberIds[0];
   fresh.corrections[id]={...fresh.corrections[id],experience:"none",status:"needs_learning"};
   fresh.corrections=confirmGroup(fresh.corrections,g.memberIds,id);
   expect(()=>validateSnapshot(fresh)).not.toThrow();
   expect(buildLearningPlan(fresh.analysis,fresh.corrections,fresh.reviewScope).learning).toHaveLength(1);
   const p=await generatePlan(fresh,1,async schema=>schema.parse({introduction:"A mocked plan for a confirmed need, not live AI.",modules:[{title:"Synthetic module",skillIds:[id],objectives:["Explain the foundational concept."],relevance:"Explicitly requested by the fictional role.",estimatedMinutes:8,prerequisiteIndexes:[]}]}));
   expect(p.modules[0].skillIds).toEqual([id]);expect(p.backlog).toEqual([]);
 });
 it("additive review extends backlog without replacing modules/progress; source/prior correction edits are stale",()=>{
   const before=fiftyOne(),g=before.reviewScope!.groups[0],id=g.memberIds[0];
   before.corrections[id]={...before.corrections[id],reviewed:true,experience:"none",status:"needs_learning"};
   const after=structuredClone(before),next=after.reviewScope!.groups.find(g=>!after.reviewScope!.selectedIds.includes(g.id))!;
   const newId=next.memberIds[0];after.corrections[newId]={...after.corrections[newId],reviewed:true,experience:"none",status:"needs_learning"};
   expect(isReviewExtension(before,after)).toBe(true);
   const plan:any={id:"existing-plan",sourceRevision:1,modules:[{id:"existing",skillIds:[id],content:{explanation:"Stable prior content"},progress:{...freshProgress(),completed:true}}]};
   const module=JSON.stringify(plan.modules);extendReviewBacklog([plan],after,1);
   expect(JSON.stringify(plan.modules)).toBe(module);expect(plan.backlog).toContain(newId);
   expect(after.corrections[id]).toEqual(before.corrections[id]);
   after.job+=" changed";expect(isReviewExtension(before,after)).toBe(false);
   after.job=before.job;after.corrections[id].addedExperience="Changed old decision";expect(isReviewExtension(before,after)).toBe(false);
 });
 it("rejects loss/duplication of requirement references in review scope",()=>{
   const s=fiftyOne();s.corrections["requirement-1"].reviewed=true;
   expect(()=>validateSnapshot(s)).not.toThrow();
   s.reviewScope!.groups.pop();expect(()=>validateSnapshot(s)).toThrow(/every original requirement/);
   const t=fiftyOne();t.corrections["requirement-1"].reviewed=true;t.reviewScope!.groups[0].memberIds.push("requirement-1");
   expect(()=>validateSnapshot(t)).toThrow(/every original requirement/);
 });
 it("JSONB-style object key ordering is not a source edit or correction change",()=>{
   const s=fiftyOne();s.corrections["requirement-1"].reviewed=true;
   const reorder=(v:any):any=>Array.isArray(v)?v.map(reorder):v&&typeof v==="object"?Object.fromEntries(Object.entries(v).reverse().map(([k,x])=>[k,reorder(x)])):v;
   const loaded=reorder(s);expect(sourceHash(loaded)).toBe(sourceHash(s));expect(isReviewExtension(loaded,s)).toBe(true);
 });
 it("React DOM: 51→15 visible groups; six-item continuation and prior corrections retained; scope resume",()=>{
   const s=fiftyOne();let latest:ReviewedSnapshot|null=null;
   const view=render(<SpcSlice initialSnapshot={s} onSnapshotChange={x=>latest=x}/>);
   expect(screen.getByTestId("text-scope-count").textContent).toContain("34 distinct competencies · 15 shown now · 19 deferred");
   fireEvent.click(screen.getByTestId("radio-experience-requirement-1-none"));
   fireEvent.click(screen.getByTestId("button-confirm-requirement-1"));
   expect((screen.getByTestId("button-generate-plan") as HTMLButtonElement).disabled).toBe(false);
   fireEvent.click(screen.getByTestId("button-review-remaining"));
   expect(screen.getByTestId("text-scope-count").textContent).toContain("6 shown now · 13 deferred");
   expect((latest as ReviewedSnapshot|null)?.corrections["requirement-1"].reviewed).toBe(true);
   const saved=structuredClone(latest!);view.unmount();render(<SpcSlice initialSnapshot={saved}/>);
   expect(screen.getByTestId("text-scope-count").textContent).toContain("6 shown now · 13 deferred");
   fireEvent.click(screen.getByTestId("button-review-pending"));
   expect(screen.getByTestId("text-scope-count").textContent).toContain("6 shown now");
   expect(screen.queryByTestId("button-confirm-requirement-1")).toBeNull();
   (record.checks as unknown[]).push({case:"React DOM continuation/remount",shownInitial:15,shownBatch:6,deferredAfter:13,result:"Pass"});
 });
 it("legacy opt-in retains all decisions and twelve competencies remain covered with eight initially selected",()=>{
   const s=fixture(core.slice(0,12));delete s.reviewScope;
   Object.values(s.corrections).forEach(c=>{c.reviewed=true;c.addedExperience="Preserved synthetic decision";});
   let latest:ReviewedSnapshot|null=null;render(<SpcSlice initialSnapshot={s} onSnapshotChange={x=>latest=x}/>);
   fireEvent.click(screen.getByTestId("button-use-prioritized"));
   expect(screen.getByTestId("text-scope-count").textContent).toContain("12 distinct competencies · 8 shown now · 0 deferred");
   expect((latest as ReviewedSnapshot|null)?.corrections).toEqual(s.corrections);
   expect((latest as ReviewedSnapshot|null)?.analysis.skills).toHaveLength(12);
 });
 it("projects the retained real T3 analysis as 8 initial + 4 deferred, retaining all twelve original IDs",()=>{
   const evidence=JSON.parse(readFileSync(resolve(process.cwd(),"../../docs/evidence/reliability/evaluation.json"),"utf8"));
   const t3=evidence.finalCaseJudgments.find((r:any)=>r.id==="T3");
   const analysis=t3.liveAnalysis.output as SkillAnalysis;
   const scope=createReviewScope(analysis,t3.exactInput.job);
   expect(analysis.skills).toHaveLength(12);expect(scope.groups).toHaveLength(12);expect(scope.selectedIds).toHaveLength(8);
   expect(scope.groups.flatMap(g=>g.memberIds).sort()).toEqual(analysis.skills.map(f=>f.id).sort());
   (record.checks as unknown[]).push({case:"Retained actual T3 analysis, current logic projection; no new model call",fullCoverage:12,initial:8,deferred:4,result:"Pass"});
 });
});
