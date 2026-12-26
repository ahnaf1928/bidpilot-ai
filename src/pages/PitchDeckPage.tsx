import { navigate } from '../lib/router.ts';

const REVENUE_ROWS = [
  { year: 'Y1', smb: 150, mid: 20, ent: 0, math: '150×$1k + 20×$6k + 0×$25k', total: 'US$0.27M' },
  { year: 'Y2', smb: 1200, mid: 200, ent: 10, math: '1,200×$1k + 200×$6k + 10×$25k', total: 'US$2.65M' },
  { year: 'Y3', smb: 6000, mid: 1000, ent: 80, math: '6,000×$1k + 1,000×$6k + 80×$25k', total: 'US$14.0M' },
  { year: 'Y4', smb: 18000, mid: 3200, ent: 350, math: '18,000×$1k + 3,200×$6k + 350×$25k', total: 'US$45.95M' },
  { year: 'Y5', smb: 32000, mid: 6000, ent: 1280, math: '32,000×$1k + 6,000×$6k + 1,280×$25k', total: 'US$100.0M' },
];

export function PitchDeckPage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div className="border-b border-slate-200 pb-6 space-y-2">
        <div className="text-xs text-slate-500">
          BidPilot AI · Business Model, Financial Projections & Expansion Roadmap
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Pitch Deck & Unit Economics
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Every financial figure, target count, and growth assumption on this page is a <strong>Projection</strong>. Traction today: <strong>none; product demo only.</strong>
        </p>
      </div>

      {/* Pricing & Unit Economics */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Annual Subscription Pricing (Projection)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[
            {
              tier: 'SMB / NGO',
              price: 'US$1,000 / yr',
              cts: 'US$120 / yr',
              cac: 'US$300',
              note: '3–25 person NGOs and IT/consulting firms bidding on donor grants and e-GP.',
            },
            {
              tier: 'Agency / Mid-market',
              price: 'US$6,000 / yr',
              cts: 'US$900 / yr',
              cac: 'US$2,000',
              note: 'Multi-team bid consultancies managing concurrent tenders and shared evidence.',
            },
            {
              tier: 'Enterprise',
              price: 'US$25,000 / yr',
              cts: 'US$5,000 / yr',
              cac: 'US$10,000',
              note: 'Regional systems integrators with SSO, residency rules, and dedicated support.',
            },
          ].map((p) => (
            <div key={p.tier} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
              <div className="text-xs font-semibold text-indigo-600">{p.tier} · Projection</div>
              <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">{p.price}</div>
              <p className="text-xs text-slate-600">{p.note}</p>
              <div className="pt-3 border-t border-slate-100 text-xs text-slate-600 space-y-1 tabular-nums">
                <div>Cost to serve (AI, hosting, support): <strong className="text-slate-900">{p.cts}</strong></div>
                <div>Target acquisition cost (CAC): <strong className="text-slate-900">{p.cac}</strong></div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Y1-Y5 Revenue Projection Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">
            5-Year Revenue & Customer Model (Projection)
          </h2>
          <span className="text-xs text-slate-500">
            Year-end paying orgs, full-year billing simplification
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Year</th>
                <th className="py-3 px-4 text-right">SMB ($1k)</th>
                <th className="py-3 px-4 text-right">Mid ($6k)</th>
                <th className="py-3 px-4 text-right">Enterprise ($25k)</th>
                <th className="py-3 px-4">Multiplication</th>
                <th className="py-3 px-4 text-right">Annual Revenue (Projection)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {REVENUE_ROWS.map((row) => (
                <tr key={row.year}>
                  <td className="py-3 px-4 font-mono font-bold text-slate-900">{row.year}</td>
                  <td className="py-3 px-4 font-mono text-right">{row.smb.toLocaleString()}</td>
                  <td className="py-3 px-4 font-mono text-right">{row.mid.toLocaleString()}</td>
                  <td className="py-3 px-4 font-mono text-right">{row.ent.toLocaleString()}</td>
                  <td className="py-3 px-4 font-mono text-xs text-slate-600">{row.math}</td>
                  <td className="py-3 px-4 font-mono font-bold text-indigo-700 text-right">{row.total}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-5 py-4 bg-slate-50 border-t border-slate-200 text-xs text-slate-700 space-y-1.5">
          <p>
            <strong>Y5 Cost to Serve (Projection):</strong> 32,000 × $120 (US$3.84M) + 6,000 × $900 (US$5.40M) + 1,280 × $5,000 (US$6.40M) = <strong>US$15.64M</strong> · Gross margin <strong>84.4%</strong> (before sales, marketing, and R&amp;D).
          </p>
          <p>
            <strong>Assumptions (Projection):</strong> Annual churn 12% (counts shown net of churn). Revenue assumes each year-end paying organisation pays a full year (simplification). Most Y5 customers must come from outside Bangladesh.
          </p>
        </div>
      </section>

      {/* Expansion Strategy: Local -> National -> Global */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">
          Expansion Roadmap: Local → National → Global
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="font-semibold text-indigo-600">Phase 1 · Local (Dhaka)</div>
            <p className="text-slate-600 leading-relaxed">
              English interface with Bangla helper labels, low-bandwidth mode, Bangladesh e-GP and donor templates, trade licence (30 June FY) checks, and BDT billing with bKash/Nagad (roadmap).
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="font-semibold text-indigo-600">Phase 2 · National (Bangladesh)</div>
            <p className="text-slate-600 leading-relaxed">
              Coverage across all 8 divisions, full Bangla UI, local document expiry rules, training partners, and data handling aligned with Bangladesh data protection law in force.
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="font-semibold text-indigo-600">Phase 3 · Global Markets</div>
            <ul className="text-slate-600 space-y-1.5 leading-relaxed">
              <li><strong>India:</strong> English/Hindi, INR, GeM tenders, DPDP Act 2023, India region.</li>
              <li><strong>Kenya:</strong> English/Swahili, KES, public &amp; NGO tenders, Data Protection Act 2019, approved-region hosting.</li>
              <li><strong>United Kingdom:</strong> English, GBP, Procurement Act 2023, UK GDPR, UK region.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Launch Kit Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <h2 className="text-base font-semibold text-slate-900">Launch Kit & First 90-Day Targets (Projection)</h2>
        <p className="text-sm text-slate-700 font-medium">&ldquo;Never lose a bid to a missing document.&rdquo;</p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600">
          <ul className="space-y-1.5 list-disc list-inside">
            <li>LinkedIn: 3 posts / week targeting Dhaka bid leads</li>
            <li>4 practical compliance &amp; e-GP readiness webinars</li>
            <li>NGO network groups and procurement forums</li>
            <li>e-GP consultants as referral partners (20% first-year share)</li>
          </ul>
          <ul className="space-y-1.5 list-disc list-inside">
            <li>First 100 customers (Projection): 20 free one-tender audits, 30 referrals, 50 partners &amp; webinars</li>
            <li><strong>Traction today: none; product demo only.</strong></li>
            <li>No fabricated customer quotes, logos, or case studies</li>
          </ul>
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={() => navigate('/presentation')}
            className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800"
          >
            Open Interactive Slide Deck (/presentation)
          </button>
        </div>
      </section>
    </div>
  );
}
