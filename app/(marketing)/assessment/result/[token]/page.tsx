import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { db } from "@/lib/assessment/server/db";
import type { Evaluation } from "@/lib/assessment/server/evaluate";
import { money } from "@/lib/assessment/server/messages";
import { publicResult } from "@/lib/assessment/server/publicResult";

// A private link: never indexed, never cached.
export const metadata: Metadata = {
  title: "Your Heartland Readiness results",
  robots: { index: false, follow: false },
};

const TOKEN = /^[A-Za-z0-9_-]{22,64}$/;
const pct = (x: number) => `${Math.round(x * 100)}%`;
const range = ([lo, hi]: [number, number]) => `${money(lo)} to ${money(hi)}`;

async function Result({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!TOKEN.test(token)) notFound();
  const { data } = await db().from("assessment_submissions").select("company, result").eq("token", token).maybeSingle();
  if (!data) notFound();
  const r = publicResult(data.result as Evaluation);

  return (
    <article className="sec sec-paper assessment-result">
      <div className="wrap">
        <p className="eyebrow">Heartland Readiness Assessment · {data.company}</p>
        <h1>
          {r.score}<span className="result-of"> / 100</span>
        </h1>
        <p className="result-tier"><strong>Tier {r.tier} of 10: {r.tierName}</strong></p>
        <p>{r.tierDescription}</p>
        {r.nextSteps && <p>{r.nextSteps}</p>}

        <h2>{r.priorities.heading}</h2>
        <ol className="result-priorities">
          {r.priorities.list.map((p) => (
            <li key={p.category}>
              <strong>{p.category}</strong> ({pct(p.pct)})
              <ul>{p.lines.filter(Boolean).map((l) => <li key={l}>{l}</li>)}</ul>
            </li>
          ))}
        </ol>

        {r.value.shown && (
          <>
            <h2>Ballpark value</h2>
            <dl className="result-value">
              <dt>Estimated value today</dt><dd>{range([r.value.todayLow, r.value.todayHigh])}</dd>
              <dt>Value with the readiness gaps closed</dt><dd>{range([r.value.closedLow, r.value.closedHigh])}</dd>
              {r.value.afterDebt && (<><dt>After paying off business debt</dt><dd>{range(r.value.afterDebt)}</dd></>)}
              {r.value.realEstateLine != null && (<><dt>Real estate (your figure)</dt><dd>{money(r.value.realEstateLine)}</dd></>)}
              {r.value.withRealEstate && (<><dt>Business plus real estate</dt><dd>{range(r.value.withRealEstate)}</dd></>)}
            </dl>
            {r.value.hasGap && (
              <p>The difference is your Readiness Gap. Working out how to close it is what the Growth &amp; Readiness Session is for.</p>
            )}
            {r.value.notes.map((n) => <p key={n} className="result-note">{n}</p>)}
            <p className="result-note">A planning estimate, not an appraisal.</p>
          </>
        )}

        <h2>Growth × Capacity: {r.map.zone}</h2>
        <p>{r.map.text}</p>

        <h2>Full breakdown</h2>
        <table className="result-table">
          <tbody>
            {r.categories.map((c) => (
              <tr key={c.name}><td>{c.name}</td><td>{pct(c.pct)}</td><td>{c.tag}</td></tr>
            ))}
          </tbody>
        </table>

        {r.industryNote && <p>{r.industryNote}</p>}
      </div>
    </article>
  );
}

export default function ResultPage({ params }: PageProps<"/assessment/result/[token]">) {
  return (
    <Suspense fallback={<div className="sec sec-paper"><div className="wrap"><p>Loading your results…</p></div></div>}>
      <Result params={params} />
    </Suspense>
  );
}
