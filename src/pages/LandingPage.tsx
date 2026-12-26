import { useState } from 'react';
import { ArrowRight, Check, Copy, Play } from 'lucide-react';
import { navigate } from '../lib/router.ts';

const LAUNCH_POST =
  'Bid teams in Dhaka: paste your tender, get a compliance checklist and a cited first draft, and see what is expired before the deadline does. Try the free demo.';

const TOUR_STEPS = [
  {
    step: '01',
    time: '0:00 – 0:45',
    title: 'Ingest & catch expired evidence',
    detail: 'Open RFP-101 as Writer, paste the Sample brief, click Analyze RFP, and inspect the red EXPIRED flag on EV-04 inside REQ-03.',
    href: '/demo-user',
    cta: 'Start as Writer',
  },
  {
    step: '02',
    time: '0:45 – 1:30',
    title: 'Set drafting tone & search proof',
    detail: 'Search "water" in the Knowledge Base to verify EV-02 expiry, then switch Tone to "concise" so the next draft reflects your org voice.',
    href: '/data',
    cta: 'Open Knowledge Base',
  },
  {
    step: '03',
    time: '1:30 – 2:15',
    title: 'Renew EV-04 & approve drafts',
    detail: 'Enter Admin mode to renew EV-04 with a future date, unblock REQ-03, approve mandatory requirements, and clear the submission gate.',
    href: '/demo-admin',
    cta: 'Open as Admin',
  },
  {
    step: '04',
    time: '2:15 – 3:00',
    title: 'Run deterministic self-audit',
    detail: 'Execute T1–T8 on isolated copies of the production rules engine, review AI call traces, and export the JSON verification report.',
    href: '/audit',
    cta: 'Open /audit',
  },
];

export function LandingPage() {
  const [copied, setCopied] = useState(false);

  const handleCopyPost = async () => {
    try {
      await navigator.clipboard.writeText(LAUNCH_POST);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="bg-slate-50">
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-10 pb-14 lg:pt-16 lg:pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
            <div className="text-xs font-medium text-slate-500 flex flex-wrap items-center gap-2">
              <span>Dhaka, Bangladesh</span>
              <span aria-hidden="true">·</span>
              <span>Donor Grants, e-GP & Enterprise RFPs</span>
              <span aria-hidden="true">·</span>
              <span>Synthetic Demo</span>
            </div>

            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.1]">
              Never lose a bid to a missing document.
            </h1>

            <p className="text-base sm:text-lg text-slate-600 max-w-xl leading-relaxed">
              Paste a tender brief, extract mandatory compliance clauses with source quotes, catch expired certificates before the bid due date, and draft cited responses — with deterministic submission gates and human approval.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate('/demo-user')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
              >
                <Play className="w-4 h-4" />
                <span>Try demo</span>
                <span className="text-xs font-normal font-bangla text-indigo-100">ডেমো দেখুন</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/demo-admin')}
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                <span>Open Admin demo</span>
              </button>
              <button
                type="button"
                onClick={() => navigate('/features')}
                className="text-sm font-medium text-indigo-600 hover:text-indigo-800 px-2 py-2 whitespace-nowrap shrink-0"
              >
                See F1–F10 claims →
              </button>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[320px] rounded-2xl overflow-hidden border border-slate-200 bg-gradient-to-br from-slate-900 to-indigo-950">
              <img
                src="/src/assets/images/bidpilot_hero_office_1798283628215.jpg"
                alt="Proposal team strategy workspace overlooking Dhaka daylight skyline"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 text-white space-y-1">
                <div className="text-xs text-slate-200 font-medium">
                  Active Demo: RFP-101 · DeltaCivic Solutions BD (synthetic)
                </div>
                <div className="text-sm font-semibold">
                  Expired evidence (EV-04) automatically blocks approval until renewed.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Full-width Working Hypothesis Metric Strip */}
        <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-6 bg-white border border-slate-200 rounded-xl p-6">
          <div>
            <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">35–60 hrs</div>
            <div className="text-xs text-slate-600 mt-1">
              Typical bid effort today (working hypothesis)
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-indigo-700 tabular-nums">&lt; 2 hrs</div>
            <div className="text-xs text-slate-600 mt-1">
              Target time to matrix + first cited draft
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">100%</div>
            <div className="text-xs text-slate-600 mt-1">
              Mandatory clauses satisfied or visibly blocked
            </div>
          </div>
          <div>
            <div className="text-2xl font-bold font-mono text-slate-900 tabular-nums">R1–R8</div>
            <div className="text-xs text-slate-600 mt-1">
              Deterministic rules — never decided by LLM
            </div>
          </div>
        </div>
      </section>

      {/* Why AI + Deterministic Gate */}
      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5">
            <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-900 aspect-[4/3]">
              <img
                src="/src/assets/images/dhaka_water_grant_1798283626516.jpg"
                alt="Municipal clean water treatment and smart telemetry metering infrastructure"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7 space-y-5">
            <div className="text-xs font-semibold text-indigo-600">Why BidPilot AI is different</div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">
              AI reads varied legal language. TypeScript enforces every gate.
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              Obligations written as &ldquo;shall furnish&rdquo; or &ldquo;bidders lacking... will not be considered&rdquo; slip past keyword rules. Gemini extracts obligations and drafts cited responses from only your top 3 verified evidence records — while deterministic TypeScript computes Readiness, expiry against the bid due date, addendum resets, and submission blocks.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
              <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
                <div className="font-semibold text-slate-900">01. Retriever</div>
                <p className="text-slate-600 mt-1">Sanitises text, flags prompt injections, returns top 3 evidence excerpts only.</p>
              </div>
              <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
                <div className="font-semibold text-slate-900">02. Domain Analyst</div>
                <p className="text-slate-600 mt-1">Gemini server-side JSON output. Cannot approve, waive, or mutate state.</p>
              </div>
              <div className="border border-slate-200 rounded-lg p-3.5 bg-slate-50">
                <div className="font-semibold text-slate-900">03. Safety Reviewer</div>
                <p className="text-slate-600 mt-1">Drops invented source quotes and fake citations like [EV-99] before display.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3-Minute Guided Tour */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-6">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-indigo-600">Interactive Walkthrough</div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900">3-Minute Guided Tour</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {TOUR_STEPS.map((item) => (
            <div key={item.step} className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="text-xs font-mono text-slate-500 flex items-center justify-between">
                  <span className="font-bold text-indigo-600">{item.step}</span>
                  <span>{item.time}</span>
                </div>
                <h3 className="text-base font-semibold text-slate-900">{item.title}</h3>
                <p className="text-xs text-slate-600 leading-relaxed">{item.detail}</p>
              </div>
              <button
                type="button"
                onClick={() => navigate(item.href)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 pt-2 border-t border-slate-100"
              >
                <span>{item.cta}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Launch Kit */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16">
        <div className="bg-slate-900 text-white rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <div className="text-xs text-indigo-300 font-semibold">Launch Kit · Go-to-Market Plan</div>
              <h2 className="text-2xl font-bold">&ldquo;Never lose a bid to a missing document.&rdquo;</h2>
              <p className="text-sm text-slate-300 leading-relaxed">{LAUNCH_POST}</p>
            </div>
            <button
              type="button"
              onClick={handleCopyPost}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-white text-slate-900 rounded-lg hover:bg-slate-100 whitespace-nowrap shrink-0 self-start"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied post' : 'Copy launch post'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-slate-800 text-xs">
            <div>
              <div className="font-semibold text-white mb-1">First 90-Day Channels (Projection)</div>
              <ul className="text-slate-300 space-y-1">
                <li>LinkedIn: 3 posts / week</li>
                <li>4 live compliance webinars</li>
                <li>NGO network groups in Dhaka</li>
                <li>e-GP consultants (20% year-1 referral share)</li>
              </ul>
            </div>
            <div>
              <div className="font-semibold text-white mb-1">First 100 Customers Plan (Projection)</div>
              <ul className="text-slate-300 space-y-1">
                <li>20 via free one-tender compliance audits</li>
                <li>30 via referrals from audited bid teams</li>
                <li>50 via partners and webinar workshops</li>
              </ul>
            </div>
            <div>
              <div className="font-semibold text-white mb-1">Honest Traction Disclosure</div>
              <p className="text-slate-300 leading-relaxed">
                Traction today: <strong>none; product demo only.</strong> No invented customers, quotes, or partner logos.
              </p>
              <button
                type="button"
                onClick={() => navigate('/pitchdeck')}
                className="mt-3 text-indigo-300 hover:text-indigo-200 font-semibold underline"
              >
                View full financials & global plan →
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
