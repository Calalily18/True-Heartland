/**
 * The results screen in Ryan's design (docx v4). Renders a PublicResult from the server only:
 * nothing here scores anything, and the Readiness Gap never shows figures.
 */
import Link from "next/link";
import content from "@/lib/assessment/content.json";
import { money } from "@/lib/assessment/server/messages";
import type { PublicResult } from "@/lib/assessment/server/publicResult";

const words = content.result;
const pct = (x: number) => Math.round(x * 100);

/** Radar order and short labels follow the category order, not the score. */
const CATEGORY_ORDER = [
  ["Leadership & Dependency", "Leadership"], ["Financial Health", "Financial"],
  ["Sales & Customer Concentration", "Sales"], ["Marketing", "Marketing"],
  ["Operations & Systems", "Operations"], ["People & Culture", "People"],
  ["Legal & Risk", "Legal"], ["Growth & Exit Planning", "Growth"],
] as const;

const ZONES: Record<string, { color: string; sub: string }> = {
  Leverage: { color: "#356834", sub: "high growth, high capacity" },
  Burnout: { color: "#9E7B47", sub: "high growth, low capacity" },
  Stagnant: { color: "#5A7082", sub: "low growth, high capacity" },
  Danger: { color: "#121E26", sub: "low growth, low capacity" },
};

export const tierClass = (tier: number) => (tier <= 3 ? "risk" : tier <= 7 ? "building" : "ready");
const tagClass = (tag: string) => (tag === "Needs work" ? "risk" : tag === "Developing" ? "building" : "ready");

/** Ten-segment half-circle gauge with a needle at the score. */
export function Gauge({ score, compact = false }: { score: number; compact?: boolean }) {
  const cx = 160, cy = 160, r = 120, gap = 1.2;
  const arcs = Array.from({ length: 10 }, (_, i) => {
    const a1 = ((180 - i * 18 - gap) * Math.PI) / 180, a2 = ((180 - (i + 1) * 18 + gap) * Math.PI) / 180;
    const color = i < 3 ? "var(--barn)" : i < 7 ? "var(--wheat)" : "var(--pine)";
    const d = `M${(cx + r * Math.cos(a1)).toFixed(1)},${(cy - r * Math.sin(a1)).toFixed(1)} A${r},${r} 0 0 1 ${(cx + r * Math.cos(a2)).toFixed(1)},${(cy - r * Math.sin(a2)).toFixed(1)}`;
    return <path key={i} d={d} fill="none" stroke={color} strokeWidth={14} opacity={0.85} />;
  });
  const rad = ((180 - (Math.max(0, Math.min(100, score)) / 100) * 180) * Math.PI) / 180;
  const nx = cx + (r - 16) * Math.cos(rad), ny = cy - (r - 16) * Math.sin(rad);
  const mx = cx + r * Math.cos(rad), my = cy - r * Math.sin(rad);
  return (
    <svg viewBox={compact ? "0 0 320 180" : "0 0 320 190"} role="img" aria-label={`Readiness Score ${score} out of 100`}>
      {arcs}
      <line x1={cx} y1={cy} x2={nx.toFixed(1)} y2={ny.toFixed(1)} stroke="var(--ink)" strokeWidth={compact ? 4 : 3} strokeLinecap="round" />
      <circle cx={mx.toFixed(1)} cy={my.toFixed(1)} r={compact ? 9 : 8} fill="var(--ink)" />
      <circle cx={cx} cy={cy} r={compact ? 6 : 5} fill="var(--ink)" />
    </svg>
  );
}

export function PriorityList({ r, sample = false }: { r: PublicResult; sample?: boolean }) {
  return (
    <>
      {r.priorities.list.map((p, i) => {
        // The sample shows one line on the first priority and none on the rest, as on Ryan's page.
        const lines = p.lines.filter(Boolean).slice(0, sample ? (i === 0 ? 1 : 0) : 3);
        return (
          <div className="priority-item" key={p.category}>
            <div className="priority-num">{i + 1}</div>
            <div>
              <div className="priority-cat">
                {p.category}<span className="priority-score">{pct(p.pct)}%</span>
              </div>
              {lines.length > 0 && <ul className="priority-reasons">{lines.map((l) => <li key={l}>{l}</li>)}</ul>}
            </div>
          </div>
        );
      })}
    </>
  );
}

/** Growth x Capacity map: growth up, capacity across, a dot where this business lands. */
export function QuadrantSvg({ r }: { r: PublicResult }) {
  const x0 = 50, x1 = 270, y0 = 20, y1 = 240, midX = (x0 + x1) / 2, midY = (y0 + y1) / 2;
  const px = x0 + (Math.max(0, Math.min(100, r.map.capacity)) / 100) * (x1 - x0);
  const py = y1 - (Math.max(0, Math.min(100, r.map.growth)) / 100) * (y1 - y0);
  const label = (zone: string, x: number, y: number, anchor: "start" | "end") => (
    <text x={x} y={y} textAnchor={anchor} className={`zone-label${zone === r.map.zone ? " active" : ""}`}
      fill={ZONES[zone].color} fillOpacity={zone === r.map.zone ? 1 : 0.9}>{zone.toUpperCase()}</text>
  );
  return (
    <svg viewBox="0 0 320 270" style={{ width: "100%", maxWidth: 380, display: "block" }} role="img"
      aria-label={`Growth ${Math.round(r.map.growth)}, capacity ${Math.round(r.map.capacity)}: the ${r.map.zone} zone`}>
      <rect x={x0} y={y0} width={x1 - x0} height={y1 - y0} fill="none" stroke="var(--line)" strokeWidth={1} />
      <line x1={midX} y1={y0} x2={midX} y2={y1} stroke="var(--line)" strokeWidth={1} strokeDasharray="3,3" />
      <line x1={x0} y1={midY} x2={x1} y2={midY} stroke="var(--line)" strokeWidth={1} strokeDasharray="3,3" />
      {label("Burnout", x0 + 8, y0 + 14, "start")}
      {label("Leverage", x1 - 8, y0 + 14, "end")}
      {label("Danger", x0 + 8, y1 - 8, "start")}
      {label("Stagnant", x1 - 8, y1 - 8, "end")}
      <text x={midX} y={y1 + 22} textAnchor="middle" className="axis-label">Capacity →</text>
      <text x={x0 - 34} y={midY} textAnchor="middle" className="axis-label" transform={`rotate(-90 ${x0 - 34} ${midY})`}>Growth →</text>
      <circle cx={px} cy={py} r={7} fill="var(--barn)" />
      <circle cx={px} cy={py} r={12} fill="none" stroke="var(--barn)" strokeWidth={1.5} opacity={0.5} />
    </svg>
  );
}

export function ZoneName({ zone }: { zone: string }) {
  return <b style={{ color: ZONES[zone]?.color }}>The {zone} Zone</b>;
}

/** All scored categories on one web, in category order. */
export function RadarSvg({ r }: { r: PublicResult }) {
  const byName = new Map(r.categories.map((c) => [c.name, c.pct]));
  const cats = CATEGORY_ORDER.filter(([name]) => byName.has(name));
  const n = cats.length;
  if (n < 3) return null;
  const cx = 160, cy = 150, rad = 105;
  const pt = (i: number, f: number) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return { x: cx + rad * f * Math.cos(a), y: cy + rad * f * Math.sin(a) };
  };
  const poly = (f: (i: number) => number) => cats.map((_, i) => { const p = pt(i, f(i)); return `${p.x.toFixed(1)},${p.y.toFixed(1)}`; }).join(" ");
  return (
    <svg viewBox="-40 0 400 300" style={{ width: "100%", maxWidth: 420, display: "block" }} role="img"
      aria-label={cats.map(([name, short]) => `${short} ${pct(byName.get(name)!)}%`).join(", ")}>
      {[0.25, 0.5, 0.75, 1].map((lvl) => <polygon key={lvl} points={poly(() => lvl)} fill="none" stroke="var(--line)" strokeWidth={1} />)}
      {cats.map((_, i) => { const o = pt(i, 1); return <line key={i} x1={cx} y1={cy} x2={o.x} y2={o.y} stroke="var(--line)" strokeWidth={1} />; })}
      <polygon points={poly((i) => byName.get(cats[i][0])!)} fill="var(--barn)" fillOpacity={0.22} stroke="var(--barn)" strokeWidth={2} />
      {cats.map(([name], i) => { const p = pt(i, byName.get(name)!); return <circle key={name} cx={p.x} cy={p.y} r={3.5} fill="var(--barn)" />; })}
      {cats.map(([, short], i) => {
        const p = pt(i, 1.16);
        const anchor = Math.abs(p.x - cx) < 4 ? "middle" : p.x > cx ? "start" : "end";
        return <text key={short} x={p.x} y={p.y} textAnchor={anchor} className="radar-label">{short}</text>;
      })}
    </svg>
  );
}

/** Category bars, lowest score first (publicResult already sorts them). */
export function CategoryBars({ r, showTag = true }: { r: PublicResult; showTag?: boolean }) {
  return (
    <>
      {r.categories.map((c) => (
        <div className="cat-row" key={c.name}>
          <div className="cat-row-head">
            <span className="cat-name">{c.name}</span>
            <span className="cat-tag">{pct(c.pct)}%{showTag ? ` · ${c.tag}` : ""}</span>
          </div>
          <div className="cat-bar-track"><div className={`cat-bar-fill ${tagClass(c.tag)}`} style={{ width: `${pct(c.pct)}%` }} /></div>
        </div>
      ))}
    </>
  );
}

/** Today and gaps-closed ranges with bars. No Readiness Gap figures: the gap is described, not priced. */
export function ValueRows({ v }: { v: Extract<PublicResult["value"], { shown: true }> }) {
  const width = Math.max(4, Math.round((v.todayHigh / v.closedHigh) * 100));
  return (
    <>
      <div className="value-row">
        <div className="value-row-head"><span className="value-label">{words.todayLabel}</span><span className="value-amount">{money(v.todayLow)}–{money(v.todayHigh)}</span></div>
        <div className="value-bar-track"><div className="value-bar-fill current" style={{ width: `${width}%` }} /></div>
      </div>
      <div className="value-row">
        <div className="value-row-head"><span className="value-label">{words.closedLabel}</span><span className="value-amount">{money(v.closedLow)}–{money(v.closedHigh)}</span></div>
        <div className="value-bar-track"><div className="value-bar-fill potential" style={{ width: "100%" }} /></div>
      </div>
    </>
  );
}

function ValueBlock({ v }: { v: Extract<PublicResult["value"], { shown: true }> }) {
  return (
    <div className="value-block">
      <h2 className="block-title">{words.valueHeading}</h2>
      <p className="block-caption">{words.valueIntro}</p>
      <ValueRows v={v} />
      {v.afterDebt && (
        <p className="value-gap-note">Debt gets paid off from the sale price. After business debt, the range is roughly <b>{money(v.afterDebt[0])} to {money(v.afterDebt[1])}</b>, before taxes and fees.</p>
      )}
      {v.realEstateLine != null && (
        <div className="value-row" style={{ marginTop: 16 }}>
          <div className="value-row-head"><span className="value-label">Real estate, valued separately</span><span className="value-amount">{money(v.realEstateLine)}</span></div>
        </div>
      )}
      {v.withRealEstate && (
        <div className="value-row">
          <div className="value-row-head"><span className="value-label">Business plus real estate</span><span className="value-amount">{money(v.withRealEstate[0])}–{money(v.withRealEstate[1])}</span></div>
        </div>
      )}
      {v.notes.map((n) => <p key={n} className="value-gap-note">{n}</p>)}
      {v.hasGap && <p className="value-gap-note">{words.gapLine}</p>}
      <p className="value-sources">
        {words.disclaimer} Base multiple: average multiples from the{" "}
        <a href="https://www.ibba.org/wp-content/uploads/2026/02/market-pulse-highlights-q4-2025.pdf" target="_blank" rel="noopener noreferrer">IBBA &amp; M&amp;A Source Market Pulse</a>{" "}
        for closed deals up to $50M (Seller&apos;s Discretionary Earnings below $2M, EBITDA at $2M and above), adjusted up or down for industry.
      </p>
    </div>
  );
}

export function ResultView({ r, firstName, bookingUrl }: { r: PublicResult; firstName?: string; bookingUrl?: string }) {
  const tier = tierClass(r.tier);
  return (
    <div className="result-panel">
      <div className="gauge-wrap">
        <Gauge score={r.score} />
        <div className="gauge-score">{r.score} / 100</div>
        <div className="gauge-caption">Your Readiness Score</div>
      </div>
      <h1 className={`result-tier ${tier}`}>Tier {r.tier} of 10: {r.tierName}</h1>
      <p className="result-sub">{firstName ? `${firstName}, here's` : "Here's"} the read across {r.categories.length} categories of the business</p>
      <p className="result-desc">{r.tierDescription}</p>
      {r.nextSteps && <p className="result-narrative">{r.nextSteps}</p>}

      <section className="priorities-block">
        <h2 className="block-title">{r.priorities.heading}</h2>
        <p className="block-caption">
          {r.priorities.heading.startsWith("Your top")
            ? "Ranked by how much each area costs your score. Start at the top. Each one shows the answers pulling it down."
            : "Nothing here is a red flag. These are the areas with the most room left, ranked by how much they matter to the business."}
        </p>
        <PriorityList r={r} />
      </section>

      {r.value.shown && <ValueBlock v={r.value} />}

      <section className="chart-block">
        <h2 className="block-title">The Growth × Capacity Map</h2>
        <p className="block-caption">Growth is your revenue engine. Capacity is whether the business can take on more work without you holding it together. Where you land tells us what to stabilize, tighten, or scale first.</p>
        <div className="chart-svg-wrap"><QuadrantSvg r={r} /></div>
        <p className="zone-callout">You land in <ZoneName zone={r.map.zone} /> <span className="zone-sub">({ZONES[r.map.zone]?.sub})</span>. {r.map.text}</p>
      </section>

      <section className="chart-block">
        <h2 className="block-title">Shape of the business</h2>
        <p className="block-caption">Every category on one shape. A balanced business fills the web evenly. Spikes show where you&apos;re strong and where the business is exposed.</p>
        <div className="chart-svg-wrap"><RadarSvg r={r} /></div>
      </section>

      <section className="breakdown">
        <h2 className="block-title">Full breakdown</h2>
        <CategoryBars r={r} />
      </section>

      {r.industryNote && <p className="result-desc">{r.industryNote}</p>}
      <p className="result-disclaimer">
        This is a directional read for a planning conversation, not a formal valuation or appraisal. Real multiples vary by sub-industry, deal structure, and market conditions. The detailed work happens in the Discovery Call and the Growth &amp; Readiness Session below.
        <span className="src">
          The categories and questions follow what buyers review in due diligence, as described by{" "}
          <a href="https://masource.org/education/articles/ma-due-diligence-sellers/" target="_blank" rel="noopener noreferrer">M&amp;A Source</a> and{" "}
          <a href="https://www.bpm.com/insights/why-deals-fall-apart-in-due-diligence/" target="_blank" rel="noopener noreferrer">BPM</a>, and the eight value drivers in the{" "}
          <a href="https://valuebuildersystem.zendesk.com/hc/en-us/articles/19230822198932-Which-Value-Builder-Score-Questions-Affect-the-8-Key-Drivers" target="_blank" rel="noopener noreferrer">Value Builder System</a>.
        </span>
      </p>

      <p className="result-narrative" style={{ marginTop: 22 }}>
        <b>What happens next.</b> These results are the starting point, and a copy is on its way to your inbox. The Discovery Call is a deep dive on the areas that matter most for your business, starting with your top priorities above. If it looks like a fit, we build your written Growth &amp; Readiness Blueprint with you in a free 2-hour Growth &amp; Readiness Session. The Blueprint is yours to keep.
      </p>
      <div className="result-actions">
        <a className="btn-primary-lg" href={bookingUrl || "mailto:info@trueheartlandconsulting.com?subject=Discovery%20Call"}>Book a Discovery Call</a>
        <Link className="btn-tertiary" href="/">Retake</Link>
      </div>
    </div>
  );
}
