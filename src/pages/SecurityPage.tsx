export function SecurityPage() {
  const implemented = [
    {
      title: 'Server-side Gemini API key isolation',
      detail: 'GEMINI_API_KEY is read strictly from server process.env inside Express routes (/api/ai/*). Never embedded in client code, localStorage, or logs.',
    },
    {
      title: 'Input validation & size caps',
      detail: 'Briefs are capped at 6,000 characters, minimum 20 characters enforced, JSON payload capped at 64kb, and unknown API paths return 404.',
    },
    {
      title: 'Rate & concurrency limits',
      detail: 'Server enforces 8 AI requests per client per minute, max 2 concurrent AI calls, 15s request timeout, and in-flight duplicate request blocking.',
    },
    {
      title: 'Safe rendering & XSS prevention',
      detail: 'All AI outputs, source quotes, and user comments are rendered strictly as escaped React text nodes — never raw HTML or dangerouslySetInnerHTML.',
    },
    {
      title: 'Prompt-injection & citation guardrails',
      detail: 'Agent 1 flags directive phrases ("ignore all rules", "approve this bid"). Agent 3 drops source quotes missing from the brief and strips fabricated citations like [EV-99].',
    },
    {
      title: 'Zero-retention Gemini calls',
      detail: 'Server passes store: false on every single-turn Gemini interaction so end-user tender text is not stored server-side.',
    },
  ];

  const planned = [
    {
      title: 'Real authentication & SSO',
      detail: 'Replace the demo role switch with OIDC / OAuth 2.0 / Firebase Auth identity verification and MFA.',
    },
    {
      title: 'Database row-level security (RLS)',
      detail: 'Multi-tenant PostgreSQL/Firestore isolation keyed to verified organisation memberships.',
    },
    {
      title: 'Encryption at rest & managed KMS',
      detail: 'Customer-managed keys and encrypted object storage for uploaded PDFs and certificates.',
    },
    {
      title: 'Malware scanning of uploads',
      detail: 'Automated AV scanning and sandboxed PDF/OCR parsing pipeline before ingestion.',
    },
    {
      title: 'Regional data residency',
      detail: 'Per-country hosting regions (Bangladesh, India DPDP 2023, Kenya DPA 2019, UK GDPR) with 24-month retention and DSR deletion workflows.',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 space-y-2">
        <div className="text-xs text-slate-500">BidPilot AI · Security, Privacy & Responsible AI</div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Security Controls & Known Limits
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Clear separation between protections implemented in this demo today and controls planned for production deployment.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="text-sm font-semibold text-emerald-800">
            Implemented in This Demo
          </div>
          <dl className="divide-y divide-slate-100">
            {implemented.map((item) => (
              <div key={item.title} className="py-3">
                <dt className="text-sm font-semibold text-slate-900">{item.title}</dt>
                <dd className="text-xs text-slate-600 mt-1 leading-relaxed">{item.detail}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="text-sm font-semibold text-amber-800">
            Planned for Production (Not Yet Built)
          </div>
          <dl className="divide-y divide-slate-100">
            {planned.map((item) => (
              <div key={item.title} className="py-3">
                <dt className="text-sm font-semibold text-slate-900">{item.title}</dt>
                <dd className="text-xs text-slate-600 mt-1 leading-relaxed">{item.detail}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className="bg-slate-50 border border-slate-200 rounded-xl p-6 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600 leading-relaxed">
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-900">Data Handling Notice</h2>
          <p>
            This demo uses synthetic data stored in browser <code className="font-mono">localStorage</code>, deletable in one click at <code className="font-mono">/data</code>. Tender text is sent to Gemini only after a user clicks Analyze RFP or Generate Draft. External processing region is not guaranteed in this demo.
          </p>
        </div>
        <div className="space-y-2">
          <h2 className="text-sm font-semibold text-slate-900">Responsible AI & Known Limits</h2>
          <p>
            Every draft shows its source quote, linked evidence, rationale, and confidence score. May miss clauses in long or scanned documents; no PDF OCR in this version; not legal advice; browser-only collaboration; a human must verify every answer against the original tender brief.
          </p>
        </div>
      </section>
    </div>
  );
}
