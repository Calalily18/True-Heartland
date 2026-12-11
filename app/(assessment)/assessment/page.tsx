import type { Metadata } from "next";
import content from "@/lib/assessment/content.json";
import { formQuestions } from "@/lib/assessment/form";
import questions from "@/lib/assessment/questions.json";
import type { Answers, Question } from "@/lib/assessment/scoring";
import { evaluate, type Content } from "@/lib/assessment/server/evaluate";
import { publicResult, type PublicResult } from "@/lib/assessment/server/publicResult";
import { CategoryBars, Gauge, PriorityList, QuadrantSvg, RadarSvg, ValueRows, ZoneName } from "../_components/ResultView";
import { AssessmentForm } from "./AssessmentForm";

export const metadata: Metadata = {
  title: "The True Heartland Readiness Assessment | True Heartland Consulting",
  description:
    "A free readiness assessment for business owners. Answer questions across eight areas and get a Readiness Score, ranked priorities and a ballpark value range.",
};

const qs = questions as unknown as Question[];

/**
 * Made-up answers for the "What your results look like" strip, built the way Ryan's page builds
 * them, then scored by the same server code as a real submission. No client data.
 */
function sampleResult(): PublicResult {
  const target: Record<string, number> = {
    "Leadership & Dependency": 0.14, "Financial Health": 0.38, "Sales & Customer Concentration": 0.88,
    "Marketing": 0.82, "Operations & Systems": 0.22, "People & Culture": 0.28,
    "Legal & Risk": 0.3, "Growth & Exit Planning": 0.78,
  };
  const a: Answers = { ebitda: 900000, revenue_actual: 4000000, revenue_range: 2, industry: 0, model: 1 };
  qs.forEach((q, i) => {
    if (!q.scored || !q.category) return;
    const f = Math.max(0, Math.min(1, (target[q.category] ?? 0.5) + (((i * 7) % 5) - 2) * 0.12));
    a[q.ref] = Math.round(f * (q.options.length - 1));
  });
  return publicResult(evaluate(qs, content as unknown as Content, a));
}

function SampleStrip({ r }: { r: PublicResult }) {
  return (
    <div className="sample">
      <div className="sample-head"><h3>What your results look like</h3><span>Sample results for a made-up business</span></div>
      <div className="sample-strip">
        <div className="sample-card"><div className="sc-label">Your Readiness Score</div><div className="sc-body">
          <Gauge score={r.score} compact />
          <div className="sample-gauge-score">{r.score} / 100</div>
          <div className="sample-gauge-tier">Tier {r.tier} of 10: {r.tierName}</div>
        </div></div>
        <div className="sample-card"><div className="sc-label">Your top priorities</div><div className="sc-body"><PriorityList r={r} sample /></div></div>
        <div className="sample-card"><div className="sc-label">Growth × Capacity map</div><div className="sc-body">
          <QuadrantSvg r={r} />
          <p className="zone-callout">You land in <ZoneName zone={r.map.zone} /></p>
        </div></div>
        <div className="sample-card wide"><div className="sc-label">Shape of the business</div><div className="sc-body"><RadarSvg r={r} /></div></div>
        {r.value.shown && (
          <div className="sample-card wide"><div className="sc-label">Ballpark value and Readiness Gap</div><div className="sc-body">
            <ValueRows v={r.value} />
            {r.value.hasGap && <p className="value-gap-note">{content.result.gapLine.split(": ")[0]}.</p>}
          </div></div>
        )}
        <div className="sample-card full"><div className="sc-label">Full breakdown, lowest score first</div><div className="sc-body cols"><CategoryBars r={r} showTag={false} /></div></div>
      </div>
    </div>
  );
}

/** Opening screen copy: docx v4, Section 7 (with company added to the contact fields). */
function Intro() {
  return (
    <>
      <h1><span className="h1a">The True Heartland</span> <span className="h1b">Readiness Assessment</span></h1>
      <p className="lead">Find out how well your business runs today, whether you want it more profitable, simpler to run, or ready to sell or hand off, and what the gaps are costing you.</p>
      <div className="overview">
        <div className="ov-grid">
          <div className="ov-card"><h3>What you get</h3><ul>
            <li>A Readiness Score across eight areas, from leadership and financials to sales, operations and legal</li>
            <li>Your top priorities, ranked by what costs you the most in value and leverage</li>
            <li>A ballpark value range, if you share your earnings and revenue, and what the gaps cost you</li>
          </ul></div>
          <div className="ov-card"><h3>Who it is for</h3><ul>
            <li>Owners who want a more profitable, simpler business</li>
            <li>Owners who want it to run without them</li>
            <li>Owners thinking about a sale or a handoff</li>
          </ul></div>
        </div>
        <div className="ov-steps">
          <div><b>1</b><span><strong>Take the assessment.</strong> About fifteen minutes. Answer it the way a buyer would see the business.</span></div>
          <div><b>2</b><span><strong>See where you stand.</strong> Your Readiness Score, your top priorities, and a ballpark value range.</span></div>
          <div><b>3</b><span><strong>Discovery Call.</strong> We dig into the areas that matter most to you, starting with your top priorities.</span></div>
          <div><b>4</b><span><strong>Growth &amp; Readiness Session.</strong> Two hours, free. We build your Growth &amp; Readiness Blueprint, the plan for closing the gaps.</span></div>
        </div>
        <SampleStrip r={sampleResult()} />
      </div>
      <div className="meta">Answer it the way an outsider would see it. Honest answers get you a useful read. We ask for your name, company, phone and email at the end to show your results.</div>
    </>
  );
}

export default function AssessmentPage() {
  return (
    <AssessmentForm
      questions={formQuestions()}
      contactNote={content.email.contactNote}
      turnstileSiteKey={process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || ""}
      intro={<Intro />}
    />
  );
}
