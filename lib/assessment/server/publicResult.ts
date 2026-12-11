import type { Evaluation } from "./evaluate.ts";

/**
 * What the person who took the assessment may see: the screen result (docx Section 4).
 * Two value ranges and a Readiness Gap line without figures. The gap amounts and the
 * revenue-based check figure are team-only and are left out here.
 */
export function publicResult(r: Evaluation) {
  const v = r.value;
  return {
    score: r.score, tier: r.tier, tierName: r.tierName, tierDescription: r.tierDescription,
    categories: r.categories.map(({ name, pct, tag }) => ({ name, pct, tag })),
    priorities: r.priorities,
    map: { zone: r.map.zone, text: r.map.text, growth: r.map.growth, capacity: r.map.capacity },
    goal: r.goal, nextSteps: r.nextSteps, industry: r.industry, industryNote: r.industryNote,
    value: v.shown
      ? {
          shown: true as const,
          todayLow: v.todayLow!, todayHigh: v.todayHigh!, closedLow: v.closedLow!, closedHigh: v.closedHigh!,
          hasGap: v.gapLow != null,
          afterDebt: v.afterDebt ?? null, withRealEstate: v.withRealEstate ?? null,
          realEstateLine: v.realEstateLine ?? null, notes: v.notes,
        }
      : { shown: false as const },
  };
}
export type PublicResult = ReturnType<typeof publicResult>;
