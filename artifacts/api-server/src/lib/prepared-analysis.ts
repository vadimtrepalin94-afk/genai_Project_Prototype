import type { Analysis, Finding } from "./analysis-safety";

export const PREPARED_JOB = "Semiconductor process engineer. Monitor thin-film process measurements using statistical process control, investigate unusual process variation, communicate findings, and collaborate on instrument automation.";
export const PREPARED_BACKGROUND = "Final-year materials/physical chemistry PhD with spectroscopy, experimental design and data analysis experience. No formal SPC or manufacturing experience.";

const finding = (s: Partial<Finding> & Pick<Finding, "id" | "name" | "jobQuote">): Finding => ({
  importance: "required", status: "unknown", backgroundQuote: "",
  rationale: "This skill is relevant to a stated responsibility. Review the evidence and correct the suggestion.",
  clarification: "What relevant experience can you add?",
  beginnerObjectives: ["Explain the core concepts using a fictional example."],
  intermediateObjectives: ["Compare approaches and explain the limits of a small practice exercise."],
  nextSteps: ["Review an introductory reference.", "Work through a fictional example and record questions for a supervisor."],
  activity: "recommendation_only", ...s,
});

export function preparedAnalysis(): Analysis {
  return {
    source: "prepared", model: "No model — prepared example",
    roleSummary: "Fictional semiconductor process engineer: monitor measurements, investigate variation, communicate and collaborate.",
    skills: [
      finding({
        id: "skill-1", name: "Statistical process control", status: "potential_gap",
        jobQuote: "Monitor thin-film process measurements using statistical process control",
        backgroundQuote: "No formal SPC or manufacturing experience.",
        rationale: "The role explicitly names SPC; the learner states no formal SPC experience. Confirm practical exposure before treating this as a learning need.",
        activity: "spc",
        beginnerObjectives: ["Recognize a point beyond supplied control limits without inferring its cause."],
        intermediateObjectives: ["Distinguish control limits from engineering specification bounds."],
        nextSteps: ["Try the prepared control-chart introduction.", "Compare the same readings with fictional specifications in the optional challenge."],
      }),
      finding({
        id: "skill-2", name: "Instrument automation",
        jobQuote: "collaborate on instrument automation",
        rationale: "Automation is a role responsibility, but the summary does not establish automation experience. Ask rather than assume a deficit.",
        beginnerObjectives: ["Describe the sequence for acquiring data from an instrument using a documented interface."],
        intermediateObjectives: ["Outline logging, validation, and error-handling for an acquisition routine."],
        nextSteps: ["Read a public instrument-interface guide.", "Write pseudocode for a safe acquisition workflow; do not connect to hardware without supervision."],
      }),
      finding({
        id: "skill-3", name: "Experimental data analysis", status: "transferable",
        jobQuote: "investigate unusual process variation", backgroundQuote: "experimental design and data analysis experience.",
        rationale: "Experimental design and analysis may transfer to investigating variation; they do not establish manufacturing proficiency.",
      }),
    ],
    notes: ["Prepared sample only: no live AI call.", "Only SPC has implemented interactive practice. Other topics are recommendations, not completed courses."],
  };
}
