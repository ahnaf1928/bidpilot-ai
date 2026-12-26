import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { navigate } from '../lib/router.ts';

const SLIDES = [
  {
    kicker: 'Slide 1 of 7 · Problem',
    title: 'One missing or expired document disqualifies 40 hours of work.',
    body: 'Small NGOs and IT/consulting firms download 20–80 page briefs, copy clauses into spreadsheets, chase colleagues for certificates, and verify the night before submission. Working hypothesis: 35–60 staff hours spent per bid.',
    points: [
      'Eligibility clauses are pass/fail before technical scoring (Public Procurement Act 2006 & donor rules).',
      'Trade licences expire 30 June; tax clearance and ISO certificates expire mid-cycle.',
      'Late submission after the Asia/Dhaka deadline is rejected outright.',
    ],
  },
  {
    kicker: 'Slide 2 of 7 · Target User',
    title: 'Built for 3–25 person bid teams in Dhaka and emerging markets.',
    body: 'Proposal managers bidding on UN/NGO donor grants, Bangladesh e-GP public tenders, and private enterprise RFPs — without dedicated legal or compliance departments.',
    points: [
      'Writer role: ingests briefs, generates cited drafts, assigns owners, posts notes.',
      'Reviewer/Admin role: renews evidence, approves drafts, records waivers, clears the submission gate.',
    ],
  },
  {
    kicker: 'Slide 3 of 7 · Solution',
    title: 'A compliance matrix and cited proposal workspace with deterministic gates.',
    body: 'BidPilot AI separates language understanding from rule enforcement. Target: cut matrix + first draft from ~40 hours to under 2 hours (target, working hypothesis) while blocking non-responsive bids.',
    points: [
      'Checks evidence validity against the BID DUE DATE, not only today (Rule R3).',
      'Flags addendum changes and resets impacted approvals to pending (Rule R5).',
      'Live word counts and over-limit warnings per clause (Rule R7).',
    ],
  },
  {
    kicker: 'Slide 4 of 7 · Live Demo Flow',
    title: 'Try the full end-to-end journey in 3 minutes.',
    body: 'Every control on /app, /data, /demo-admin, and /audit runs live in your browser with clearly labeled synthetic data.',
    points: [
      'F1–F2: Sample brief ingestion + red EXPIRED warning on EV-04 inside RFP-101 REQ-03.',
      'F3–F4: Generate cited draft [EV-02], edit, approve, watch Readiness rise.',
      'F5–F10: Blocked submission gate, comments, addendum diff, concise tone, renew EV-04, T1–T8 audit.',
    ],
    cta: { label: 'Launch Workspace Demo', href: '/demo-user' },
  },
  {
    kicker: 'Slide 5 of 7 · Multi-Agent AI Harness',
    title: 'Three specialized stages under a deterministic Supervisor.',
    body: 'AI never writes state, approves bids, or invents citations. Gemini runs strictly server-side with schema validation and clear fallback labeling.',
    points: [
      'Agent 1 Retriever (deterministic): sanitises input, flags injections, sends only top 3 evidence excerpts.',
      'Agent 2 Domain Analyst (Gemini): JSON schema extract & draft with store=false and 15s timeout.',
      'Agent 3 Safety Reviewer (deterministic): drops unverified source quotes & fake citations like [EV-99].',
    ],
  },
  {
    kicker: 'Slide 6 of 7 · Impact & Business Model',
    title: 'Subscription SaaS starting in Dhaka, scaling globally (Projection).',
    body: 'Annual tiers: US$1,000 (SMB/NGO), US$6,000 (Mid-market), US$25,000 (Enterprise). Y5 projection: US$100.0M revenue, US$15.64M cost to serve, 84.4% gross margin before S&M and R&D.',
    points: [
      'Traction today: none; product demo only.',
      'Global roadmap: India (GeM, DPDP 2023), Kenya (DPA 2019), UK (Procurement Act 2023, UK GDPR).',
    ],
    cta: { label: 'View Pitch Deck Math', href: '/pitchdeck' },
  },
  {
    kicker: 'Slide 7 of 7 · Honest Limits & Next Steps',
    title: 'Transparent guardrails and human responsibility.',
    body: 'BidPilot AI is a compliance accelerator, not legal advice. Every submission requires human review against the original brief.',
    points: [
      'May miss clauses in very long or scanned documents; no PDF OCR in this version.',
      'Browser localStorage demo — collaboration is local; real auth and RBAC are planned.',
      'Processing region for external Gemini calls is not guaranteed in this demo.',
    ],
  },
];

export function PresentationPage() {
  const [index, setIndex] = useState(0);
  const slide = SLIDES[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') setIndex((i) => Math.min(SLIDES.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="text-xs font-medium text-slate-500">
          BidPilot AI · Presentation Deck (use ← / → arrow keys)
        </div>
        <div className="text-xs font-mono text-slate-600 tabular-nums">
          {index + 1} / {SLIDES.length}
        </div>
      </div>

      <article className="bg-slate-900 text-white rounded-2xl p-8 sm:p-12 min-h-[420px] flex flex-col justify-between gap-8">
        <div className="space-y-5">
          <div className="text-xs font-semibold text-indigo-300">{slide.kicker}</div>
          <h1 className="text-2xl sm:text-4xl font-bold tracking-tight leading-tight max-w-3xl">
            {slide.title}
          </h1>
          <p className="text-sm sm:text-base text-slate-300 max-w-3xl leading-relaxed">
            {slide.body}
          </p>
          <ul className="space-y-2.5 pt-2 text-sm text-slate-200 list-disc list-inside max-w-3xl">
            {slide.points.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-slate-800">
          <div>
            {slide.cta && (
              <button
                type="button"
                onClick={() => navigate(slide.cta!.href)}
                className="px-4 py-2 text-xs font-semibold bg-indigo-600 text-white rounded-lg hover:bg-indigo-500"
              >
                {slide.cta.label}
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={index === 0}
              onClick={() => setIndex((i) => Math.max(0, i - 1))}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium bg-slate-800 text-white rounded-lg hover:bg-slate-700 disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" />
              Prev
            </button>
            <button
              type="button"
              disabled={index === SLIDES.length - 1}
              onClick={() => setIndex((i) => Math.min(SLIDES.length - 1, i + 1))}
              className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium bg-white text-slate-900 rounded-lg hover:bg-slate-100 disabled:opacity-40"
            >
              Next
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </article>

      <div className="flex flex-wrap items-center justify-center gap-2">
        {SLIDES.map((s, idx) => (
          <button
            key={s.kicker}
            type="button"
            onClick={() => setIndex(idx)}
            className={`px-3 py-1.5 text-xs rounded-lg border transition-colors ${
              idx === index
                ? 'bg-indigo-600 text-white border-indigo-600 font-medium'
                : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
            }`}
          >
            {idx + 1}
          </button>
        ))}
      </div>
    </div>
  );
}
