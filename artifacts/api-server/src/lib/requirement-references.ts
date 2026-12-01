export class ModelResponseFailure extends Error {}

/** Identity is server-owned, never a natural-language name or array position.
 * Reject the entire batch on missing/duplicate/foreign references; never zip,
 * fuzzy-match names, or accept a partial comparison.
 */
export function joinRequirementReferences<
  R extends { requirementRef: string },
  F extends { requirementRef: string },
>(requirements: R[], findings: F[]): (R & F)[] {
  const expected = new Set(requirements.map(r => r.requirementRef));
  const received = new Set(findings.map(f => f.requirementRef));
  if (expected.size !== requirements.length || findings.length !== requirements.length ||
      received.size !== findings.length || [...received].some(id => !expected.has(id))) {
    throw new ModelResponseFailure("AI comparison references were incomplete or inconsistent.");
  }
  const byId = new Map(findings.map(f => [f.requirementRef, f]));
  return requirements.map(r => ({ ...byId.get(r.requirementRef)!, ...r }));
}
