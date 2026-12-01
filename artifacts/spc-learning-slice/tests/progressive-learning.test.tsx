import { describe, it, expect } from "vitest";
import { applyEvent, freshProgress, validateSnapshot, type StoredModule } from "../../api-server/src/lib/learning/domain";
import { learningNeeds, generatePlan } from "../../api-server/src/lib/learning/generation";
import { groundFindings, inputProblem } from "../../api-server/src/lib/analysis-safety";
import { summarizeModule } from "../src/lib/module-summary";
import { buildLearningPlan, initialCorrections } from "../src/lib/learning-plan";
import { compileSection, validateSection } from "../../api-server/src/lib/learning/progressive";
import { render, screen, fireEvent } from "@testing-library/react";
import { ModuleHistory } from "../src/components/learning/module-history";
import { ExerciseCard } from "../src/components/learning/exercise-card";

const finding = (n: number) => ({
  id: `skill-${n}`, name: `Skill ${n}`, category: n < 5 ? "Methods" : "Workflow",
  basis: "explicit" as const, requirementType: "skill" as "skill" | "eligibility",
  importance: "required" as const, jobQuote: `Competency ${n} is required.`, backgroundQuote: "",
  status: "unknown" as const, rationale: "Explicit role requirement, experience needs confirmation.",
  clarification: "What experience do you have?", beginnerObjectives: ["Explain the basic method."],
  intermediateObjectives: ["Apply evidence to a practical decision."], nextSteps: ["Practice with synthetic data."],
  activity: "recommendation_only" as const,
});
const snapshot = () => {
  const skills = Array.from({length: 14}, (_,i) => finding(i+1));
  const analysis = { source: "live" as const, model: "synthetic, no live call", roleSummary: "Synthetic role", skills, notes: [] };
  return { job: skills.map(f => f.jobQuote).join(" "), background: "Synthetic learner mentions only one laboratory method.",
    mode: "live" as const, analysis, practice: {}, corrections: Object.fromEntries(skills.map(f => [f.id, { status: "unsure" as const, level: "beginner" as const, reviewed: true, addedExperience: "" }])) };
};
const moduleFixture = (): StoredModule => ({
  id: "m", title: "Synthetic module", skillIds: ["s"], level: "beginner", objectives: ["Apply a sequence safely."],
  relevance: "Hypothetical training only.", estimatedMinutes: 20, prerequisiteIds: [], history: [], reports: [], progress: freshProgress(),
  outline: ["one", "two"].map(id => ({ id, title: id, purpose: "Practice", objectives: ["Apply a sequence safely."], prerequisites: [] })),
  content: {
    explanation: "Synthetic explanation.", workedExample: "Synthetic worked example.", simplerExplanation: "Simpler.", completionSummary: "Practiced, not proficiency.",
    sections: [{id: "one",title:"one",explanation:"Synthetic",workedExample:"Synthetic",simplerExplanation:"Simple",takeaways:"Check dependencies.",exerciseIds:["q"]}],
    exercises: [{ id:"q",kind:"scenario",interaction:"single_choice",prompt:"Which step follows verification?",optional:false,
      choices:[{id:"a",text:"Record the verified result.",feedback:"Correct: records follow verification."},{id:"b",text:"Report an unchecked result.",feedback:"Incorrect: verification must happen first."},{id:"c",text:"Skip the comparison.",feedback:"Incorrect: comparison is needed."}],
      correctChoiceId:"a",hints:["Consider which result is verified."],objectiveIndexes:[0] }],
  },
});
describe("expanded inventory and progressive persistence logic (synthetic, no browser or AI)", () => {
  it("compiles the same written rubric into displayed criteria and executable groups", () => {
    const m=moduleFixture(), e:any={...m.content!.exercises[0],interaction:"short_explanation",correctOrder:[],rubric:[{criterion:"Check the baseline first.",acceptedTerms:["verify","check"]}]};
    const c=compileSection({exercises:[e]} as any);
    expect(c.exercises[0].assessmentCriteria).toEqual(["Check the baseline first. Accepted keywords/phrases: verify; check."]);
    expect(c.exercises[0].requiredTerms).toEqual([["verify","check"]]);
    expect(()=>compileSection({exercises:[{...e,rubric:[{criterion:"Check the baseline.",acceptedTerms:["UCL','LCL"]}]}]} as any)).toThrow();
    expect(()=>compileSection({exercises:[{...e,rubric:[]}]} as any)).toThrow(/Rubric/);
  });
  it("retains fourteen grounded requirements, omissions unknown and no cap on save", () => {
    const s = snapshot();
    expect(groundFindings(s.analysis.skills,s.job,s.background)).toHaveLength(14);
    validateSnapshot(s);
    expect(initialCorrections(s.analysis)["skill-14"].status).toBe("unsure");
  });
  it("confirmed omissions enter plan; known records stay but are not deficits; eligibility never trains", () => {
    const s:any = snapshot();
    s.corrections["skill-12"] = {...s.corrections["skill-12"], status:"needs_learning",experience:"none"};
    s.corrections["skill-13"] = {...s.corrections["skill-13"], status:"have_experience",experience:"proficient"};
    s.analysis.skills[13].requirementType="eligibility";
    s.corrections["skill-14"].status="needs_learning";
    expect(learningNeeds(s).map(f=>f.id)).toEqual(["skill-12"]);
    const p=buildLearningPlan(s.analysis,s.corrections);
    expect(p.learning.map(f=>f.id)).toEqual(["skill-12"]);
    expect(p.strengths.map(f=>f.id)).toContain("skill-13");
    expect(s.analysis.skills).toHaveLength(14);
  });
  it("retains every omitted plan need in backlog and rejects known selected IDs", async () => {
    const s:any=snapshot();
    Object.values(s.corrections).forEach((c:any)=>{c.status="needs_learning";c.experience="none";});
    const fake:any=async()=>({introduction:"Synthetic priority selection for local testing.",modules:[{title:"First skill",skillIds:["skill-1"],objectives:["Apply a supplied method."],relevance:"Explicitly requested in the synthetic role.",estimatedMinutes:10,prerequisiteIndexes:[]}]});
    const p=await generatePlan(s,1,fake);
    expect(p.backlog).toHaveLength(13);
    s.corrections["skill-1"].status="have_experience";
    s.corrections["skill-1"].experience="proficient";
    await expect(generatePlan(s,1,fake,["skill-1"])).rejects.toThrow(/confirmed learning/);
  });
  it("long input has an explicit incomplete-analysis recovery, not truncation", () => {
    expect(inputProblem("role ".repeat(2500),"job")).toMatch(/No text was truncated/);
  });
  it("eligibility evidence may omit learning objectives instead of fabricating a degree lesson", () => {
    const s=snapshot(), f={...s.analysis.skills[0],requirementType:"eligibility" as const,beginnerObjectives:[],intermediateObjectives:[],nextSteps:[]};
    expect(groundFindings([f],s.job,s.background)).toHaveLength(1);
  });
  it("quality checks reject duplicate options, answer-order leaks and quiz-only guided practice", () => {
    const m=moduleFixture();
    const e:any={...m.content!.exercises[0],interaction:"single_choice",requiredTerms:[],correctOrder:[],assessmentCriteria:[]};
    const raw:any={exercises:[structuredClone(e),structuredClone(e)]};
    raw.exercises[0].choices[1].text=raw.exercises[0].choices[0].text;
    expect(()=>validateSection(raw,{...m,content:undefined})).toThrow(/Duplicate/);
    const seq:any={...e,interaction:"sequencing",correctOrder:["a","b","c"],prompt:"Put these in order:\n1. Record.\n2. Review."};
    expect(()=>validateSection({exercises:[seq,e]} as any,{...m,content:undefined})).toThrow(/numbered/);
    expect(()=>validateSection({exercises:[{...seq,prompt:"Put the statements in the most sensible order for explaining SPC basics."},e]} as any,{...m,content:undefined})).toThrow(/presentation order/);
    expect(()=>validateSection({exercises:[e,e]} as any,{...m,content:undefined},1)).toThrow(/Guided practice/);
    const written={...e,interaction:"short_explanation",assessmentCriteria:["Mention a raw response."],requiredTerms:[["raw"],["response"]]};
    expect(()=>validateSection({exercises:[written,e]} as any,{...m,content:undefined})).toThrow(/own example answer/);
    expect(()=>validateSection({workedExample:"An Xbar chart shows subgroup means. Product specifications are 97 to 103 nm.",exercises:[e,e]} as any,{...m,content:undefined})).toThrow(/individuals or means/);
  });
  it("opening and a correct first section do not complete pending sections", () => {
    const m=moduleFixture(); applyEvent(m,"open");
    expect(m.progress.completed).toBe(false);
    applyEvent(m,"answer","q","a");
    expect(m.progress.completed).toBe(false);
    expect(summarizeModule(m).full).toBe(false);
    expect(summarizeModule(m).sectionsGenerated).toBe(1);
  });
  it("wrong/hint/retry preserves immutable first attempt and summary eventual performance", () => {
    const m=moduleFixture(); applyEvent(m,"answer","q","b");applyEvent(m,"hint","q");applyEvent(m,"answer","q","a");
    const s=summarizeModule(m);
    expect(s.firstUnaided).toBe(0);expect(s.eventualAfterRetry).toBe(1);expect(s.hintsTotal).toBe(1);
    expect(m.progress.exercises.q.firstAttemptCorrect).toBe(false);
    expect(m.progress.exercises.q.optionFeedback).toHaveLength(3);
  });
  it("all generated sections plus actual correct activities complete; reload preserves metrics", () => {
    const m=moduleFixture();m.content!.sections!.push({...m.content!.sections![0],id:"two",exerciseIds:[]});
    applyEvent(m,"answer","q","a");
    const reloaded=JSON.parse(JSON.stringify(m));
    expect(reloaded.progress.completed).toBe(true);expect(summarizeModule(reloaded).full).toBe(true);
    reloaded.progress.rejected=true; expect(summarizeModule(reloaded).full).toBe(false);
  });
  it("sequencing and written rubric grade actual supplied responses with retries", () => {
    const m=moduleFixture();const q=m.content!.exercises[0];
    q.interaction="sequencing";q.correctOrder=["b","a","c"];
    applyEvent(m,"answer","q",undefined,"a,b,c");expect(m.progress.exercises.q.correct).toBe(false);
    applyEvent(m,"answer","q",undefined,"b,a,c");expect(m.progress.exercises.q.correct).toBe(true);
    m.progress=freshProgress();q.interaction="short_explanation";q.requiredTerms=[["verify","check"],["record","document"]];q.assessmentCriteria=["Include checking then recording."];
    applyEvent(m,"answer","q",undefined,"I will check.");expect(m.progress.exercises.q.correct).toBe(false);
    applyEvent(m,"answer","q",undefined,"Check, then document the result.");expect(m.progress.exercises.q.correct).toBe(true);
    expect(m.progress.exercises.q.feedback).toMatch(/not semantic/);
  });
  it("keeps archived section teaching and actual feedback available read-only", () => {
    const m=moduleFixture();applyEvent(m,"answer","q","b");
    const view=render(<ModuleHistory history={[{archivedAt:"2026-12-01T00:00:00Z",content:m.content!,progress:m.progress}]} />);
    expect(screen.getByText("Check dependencies.")).toBeTruthy();
    expect(screen.getByText(/verification must happen first/)).toBeTruthy();
    expect(screen.queryByRole("button",{name:/Check answer/})).toBeNull();
    view.unmount();
  });
  it("lets the learner flag a specific questionable activity without attempting it", () => {
    const m=moduleFixture();let flagged=0, answered=0;
    const view=render(<ExerciseCard ex={m.content!.exercises[0]} n={1} objectives={m.objectives} editable pending={false} current={false} simplerShown={false} onSelect={()=>{}} onAnswer={()=>answered++} onHint={()=>{}} onSimpler={()=>{}} onFlag={()=>flagged++} />);
    fireEvent.click(screen.getByRole("button",{name:"Flag this question"}));
    expect(flagged).toBe(1);expect(answered).toBe(0);
    view.unmount();
  });
});
