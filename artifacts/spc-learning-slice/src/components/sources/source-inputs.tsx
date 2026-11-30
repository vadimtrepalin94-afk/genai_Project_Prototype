import type { AnalysisSources, BgMethod, JobMethod } from "@/hooks/use-analysis-sources";
import { MAX_ANALYSIS_CHARS as MAX } from "@/lib/upload";
import { DocumentSourcePanel } from "@/components/sources/document-source";
import { JobLinkPanel } from "@/components/sources/job-link-source";
import { MethodChoice } from "@/components/sources/method-choice";
// Specialize outside JSX: preview metadata instrumentation cannot handle
// explicit type arguments on JSX tags.
const JobMethodChoice = MethodChoice<JobMethod>;
const BackgroundMethodChoice = MethodChoice<BgMethod>;

const JOB_OPTS = [["link", "Paste job link"], ["upload", "Upload job description"], ["text", "Type or paste text"]] as const satisfies readonly (readonly [JobMethod, string])[];
const BG_OPTS = [["upload", "Upload résumé/CV"], ["text", "Type or paste text"]] as const satisfies readonly (readonly [BgMethod, string])[];

type Props = {
  src: AnalysisSources; prepared: boolean;
  errJob?: string; errBg?: string; errCover?: string;
};

export function SourceInputs({ src, prepared, errJob, errBg, errCover }: Props) {
  const { job, bg } = src;
  return (
    <>
      <section className="srcgroup" aria-labelledby="g-job">
        <h3 id="g-job">Target job</h3>
        <JobMethodChoice name="job-method" legend="How will you provide the job?" value={src.jobMethod} options={JOB_OPTS} onChange={src.setJobMethod} testPrefix="radio-job-method" />
        {src.jobMethod === "text" && (
          <>
            <label htmlFor="job">Target job description</label>
            <textarea id="job" value={job} maxLength={MAX + 500} onChange={(e) => src.setJob(e.target.value)}
              aria-invalid={!!errJob} aria-describedby={`job-count${errJob ? " job-err" : ""}`} data-testid="input-job" />
            <p className={`count${job.length > MAX ? " over" : ""}`} id="job-count">{job.length.toLocaleString()} / {MAX.toLocaleString()}</p>
          </>
        )}
        {src.jobMethod === "upload" && <DocumentSourcePanel id="job" noun="job description" doc={src.jobDoc} error={errJob} />}
        {src.jobMethod === "link" && <JobLinkPanel link={src.link} onFallback={src.setJobMethod} />}
        {errJob && <p className="err" id="job-err" data-testid="error-job">{errJob}</p>}
      </section>

      <section className="srcgroup" aria-labelledby="g-bg">
        <h3 id="g-bg">Your background</h3>
        <BackgroundMethodChoice name="bg-method" legend="How will you provide your background? Either one is enough." value={src.bgMethod} options={BG_OPTS} onChange={src.setBgMethod} testPrefix="radio-bg-method" />
        {src.bgMethod === "text" && (
          <>
            <label htmlFor="skills">Your background</label>
            <textarea id="skills" value={bg} maxLength={MAX + 500} onChange={(e) => src.setBg(e.target.value)}
              aria-invalid={!!errBg} aria-describedby={`bg-count${errBg ? " skills-err" : ""}`} data-testid="input-skills" />
            <p className={`count${bg.length > MAX ? " over" : ""}`} id="bg-count">{bg.length.toLocaleString()} / {MAX.toLocaleString()}</p>
          </>
        )}
        {src.bgMethod === "upload" && <DocumentSourcePanel id="bg" noun="résumé/CV" doc={src.bgDoc} error={errBg} />}
        {errBg && <p className="err" id="skills-err" data-testid="error-skills">{errBg}</p>}
      </section>

      <section className="srcgroup optional" aria-labelledby="g-cover">
        <h3 id="g-cover">Cover letter <span className="tag">Optional, supplemental</span></h3>
        <p className="sub">Not a substitute for your background. Aspirations in a cover letter are not treated as evidence, and conflicts with your background are flagged for you to reconcile.</p>
        <DocumentSourcePanel id="cover" noun="cover letter" doc={src.cover} error={errCover} />
        {(src.cover.extracted || src.cover.busy) && (
          <label className="check">
            <input type="checkbox" checked={src.coverIncluded} onChange={(e) => src.setCoverIncluded(e.target.checked)} data-testid="checkbox-include-cover" />
            <span>Include this cover letter in the analysis{prepared ? " (not available in prepared mode)" : ""}. Unticking keeps it here without sending it.</span>
          </label>
        )}
        {errCover && <p className="err" data-testid="error-cover">{errCover}</p>}
      </section>
    </>
  );
}
