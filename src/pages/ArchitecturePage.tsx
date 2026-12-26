export function ArchitecturePage() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 space-y-2">
        <div className="text-xs text-slate-500">BidPilot AI · System Architecture & Trust Boundaries</div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Architecture & Agent Harness
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Deterministic rules enforce scoring, expiry, waivers, and submission gates. Gemini handles only language extraction and cited drafting behind a server-side trust boundary.
        </p>
      </div>

      {/* Inline SVG Architecture Diagram with Trust Boundaries */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 overflow-x-auto">
        <svg
          viewBox="0 0 960 390"
          className="w-full min-w-[740px] h-auto"
          role="img"
          aria-label="BidPilot AI architecture diagram showing browser client, server API, and Gemini external AI trust boundaries"
        >
          <defs>
            <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#475569" />
            </marker>
          </defs>

          {/* Trust Boundary 1: Browser Client */}
          <rect x="20" y="20" width="320" height="350" rx="14" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.5" strokeDasharray="6 4" />
          <text x="36" y="46" fontSize="12" fontWeight="700" fill="#0F172A">Trust Boundary 1 · Browser Client</text>
          <text x="36" y="62" fontSize="10" fill="#64748B">No secrets · Demo role switch · localStorage</text>

          <rect x="40" y="84" width="280" height="58" rx="8" fill="#FFFFFF" stroke="#CBD5E1" />
          <text x="56" y="108" fontSize="12" fontWeight="600" fill="#0F172A">React SPA (12 Public Routes)</text>
          <text x="56" y="126" fontSize="10" fill="#475569">/app, /data, /admin, /audit, /features</text>

          <rect x="40" y="162" width="280" height="58" rx="8" fill="#FFFFFF" stroke="#4F46E5" strokeWidth="1.5" />
          <text x="56" y="186" fontSize="12" fontWeight="600" fill="#312E81">Agent 1 · Retriever (Deterministic)</text>
          <text x="56" y="204" fontSize="10" fill="#475569">Sanitise · flag injection · top 3 evidence</text>

          <rect x="40" y="240" width="280" height="58" rx="8" fill="#FFFFFF" stroke="#059669" strokeWidth="1.5" />
          <text x="56" y="264" fontSize="12" fontWeight="600" fill="#065F46">Deterministic Rules Engine (R1–R8)</text>
          <text x="56" y="282" fontSize="10" fill="#475569">Readiness · expiry · waiver · gate · audit</text>

          <rect x="40" y="316" width="280" height="36" rx="8" fill="#0F172A" />
          <text x="56" y="339" fontSize="11" fontWeight="600" fill="#F8FAFC">localStorage (Synthetic · 1-Click Delete)</text>

          {/* Trust Boundary 2: Express Server */}
          <rect x="380" y="20" width="290" height="350" rx="14" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="1.5" strokeDasharray="6 4" />
          <text x="396" y="46" fontSize="12" fontWeight="700" fill="#1E1B4B">Trust Boundary 2 · Node / Express Server</text>
          <text x="396" y="62" fontSize="10" fill="#4338CA">Holds GEMINI_API_KEY in process.env</text>

          <rect x="400" y="84" width="250" height="68" rx="8" fill="#FFFFFF" stroke="#A5B4FC" />
          <text x="416" y="108" fontSize="12" fontWeight="600" fill="#0F172A">API Guardrails & Limits</text>
          <text x="416" y="125" fontSize="10" fill="#475569">6k char max · 8 req/min · 2 concurrent</text>
          <text x="416" y="140" fontSize="10" fill="#475569">15s timeout · allowlisted /api/ai/*</text>

          <rect x="400" y="176" width="250" height="68" rx="8" fill="#FFFFFF" stroke="#A5B4FC" />
          <text x="416" y="200" fontSize="12" fontWeight="600" fill="#0F172A">Agent 3 · Safety Reviewer</text>
          <text x="416" y="217" fontSize="10" fill="#475569">Schema check · drop invented quotes</text>
          <text x="416" y="232" fontSize="10" fill="#475569">Strip unverified citations ([EV-99])</text>

          <rect x="400" y="268" width="250" height="68" rx="8" fill="#FFFBEB" stroke="#F59E0B" />
          <text x="416" y="292" fontSize="12" fontWeight="600" fill="#92400E">Local Rules Fallback</text>
          <text x="416" y="309" fontSize="10" fill="#78350F">Must/shall extractor &amp; cited template</text>
          <text x="416" y="324" fontSize="10" fill="#78350F">Explicitly labeled (never faked as live)</text>

          {/* Trust Boundary 3: External AI */}
          <rect x="710" y="20" width="230" height="350" rx="14" fill="#F1F5F9" stroke="#475569" strokeWidth="1.5" strokeDasharray="6 4" />
          <text x="726" y="46" fontSize="12" fontWeight="700" fill="#0F172A">Trust Boundary 3 · External AI</text>
          <text x="726" y="62" fontSize="10" fill="#64748B">Stateless · store: false</text>

          <rect x="730" y="128" width="190" height="120" rx="10" fill="#0F172A" />
          <text x="746" y="158" fontSize="13" fontWeight="700" fill="#FFFFFF">Agent 2 · Domain Analyst</text>
          <text x="746" y="180" fontSize="10" fill="#CBD5E1">@google/genai Interactions API</text>
          <text x="746" y="198" fontSize="10" fill="#CBD5E1">JSON Schema (extract / draft)</text>
          <text x="746" y="216" fontSize="10" fill="#A5B4FC">Read-only · cannot write state</text>
          <text x="746" y="232" fontSize="10" fill="#94A3B8">Model: server-configured default</text>

          {/* Arrows */}
          <line x1="320" y1="191" x2="398" y2="122" stroke="#475569" strokeWidth="1.8" markerEnd="url(#arrow)" />
          <line x1="650" y1="122" x2="728" y2="170" stroke="#475569" strokeWidth="1.8" markerEnd="url(#arrow)" />
          <line x1="728" y1="210" x2="652" y2="210" stroke="#475569" strokeWidth="1.8" markerEnd="url(#arrow)" />
          <line x1="400" y1="210" x2="322" y2="265" stroke="#475569" strokeWidth="1.8" markerEnd="url(#arrow)" />
          <line x1="180" y1="298" x2="180" y2="314" stroke="#475569" strokeWidth="1.8" markerEnd="url(#arrow)" />
          <line x1="525" y1="244" x2="525" y2="266" stroke="#D97706" strokeWidth="1.5" strokeDasharray="4 3" markerEnd="url(#arrow)" />
        </svg>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 text-xs">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <div className="font-semibold text-slate-900">No full-database prompts</div>
          <p className="text-slate-600 leading-relaxed">
            Agent 1 sends only the top 3 matching evidence excerpts (ID, version, validity date), active org memory, and relevant rules R1–R8. Comments, audit logs, and secrets are never transmitted.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <div className="font-semibold text-slate-900">Deterministic enforcement</div>
          <p className="text-slate-600 leading-relaxed">
            Readiness scoring, expiry against the bid due date, addendum approval resets, and late-submission locks execute in pure TypeScript shared by the UI and the /audit suite.
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <div className="font-semibold text-slate-900">Explicit failure & fallback</div>
          <p className="text-slate-600 leading-relaxed">
            Invalid JSON retries once (never on auth or quota errors). When falling back to deterministic extraction or templates, the UI explicitly labels it &ldquo;Local rules fallback&rdquo;.
          </p>
        </div>
      </div>
    </div>
  );
}
