import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, RotateCcw } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatDhakaTime, isEvidenceExpiredToday } from '../lib/rules.ts';
import { navigate } from '../lib/router.ts';
import type { ToneOption } from '../lib/types.ts';

function defaultFutureDate(): string {
  const d = new Date();
  d.setUTCFullYear(d.getUTCFullYear() + 1);
  return d.toISOString().slice(0, 10);
}

export function AdminPage({ autoReviewer = false }: { autoReviewer?: boolean }) {
  const {
    state,
    setRole,
    renewEvidence,
    approveRequirement,
    rejectRequirement,
    updateMemory,
    resetDemoData,
  } = useApp();

  useEffect(() => {
    if (autoReviewer && state.role !== 'reviewer') {
      setRole('reviewer', 'Entered Admin console via /demo-admin as Reviewer/Admin.');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoReviewer]);

  const [dates, setDates] = useState<Record<string, string>>(() => {
    const map: Record<string, string> = {};
    for (const ev of state.evidence) {
      map[ev.id] = isEvidenceExpiredToday(ev) ? defaultFutureDate() : ev.validUntil;
    }
    return map;
  });

  const [feedback, setFeedback] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const [orgName, setOrgName] = useState(state.memory.orgName);
  const [tone, setTone] = useState<ToneOption>(state.memory.tone);
  const [launchRegion, setLaunchRegion] = useState(state.memory.launchRegion);

  const queue = state.requirements.filter((r) => r.status === 'drafted' || r.status === 'pending');

  const handleRenew = (evId: string) => {
    const nextDate = dates[evId] || defaultFutureDate();
    const res = renewEvidence(evId, nextDate);
    setFeedback({ kind: res.ok ? 'success' : 'error', text: res.message });
  };

  const handleApproveItem = (reqId: string) => {
    const res = approveRequirement(reqId);
    setFeedback({ kind: res.ok ? 'success' : 'error', text: res.message });
  };

  const handleRejectItem = (reqId: string) => {
    const res = rejectRequirement(reqId, 'Returned from Admin approval queue for revision.');
    setFeedback({ kind: res.ok ? 'success' : 'error', text: res.message });
  };

  const handleSaveMemory = (e: React.FormEvent) => {
    e.preventDefault();
    updateMemory({ orgName, tone, launchRegion });
    setFeedback({ kind: 'success', text: `Memory updated (Tone: ${tone}).` });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs text-slate-500">
            BidPilot AI · Reviewer / Admin Console (Demo Role Switch)
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Admin Controls & Evidence Renewal
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Renew expired certificates like EV-04, approve or return requirement drafts, edit organisation memory, review AI traces, or reset demo data.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => navigate('/app')}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            Open Workspace
          </button>
          <span className="text-xs text-slate-600 px-3 py-2 bg-slate-100 rounded-lg border border-slate-200">
            Role: <strong className="text-slate-900">{state.role === 'reviewer' ? 'Reviewer / Admin' : 'Writer'}</strong>
          </span>
        </div>
      </div>

      {state.role !== 'reviewer' && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3 text-sm text-amber-900">
          <span>You are currently in Writer mode. Admin renewals and approvals require the Reviewer/Admin role.</span>
          <button
            type="button"
            onClick={() => setRole('reviewer')}
            className="px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            Switch to Reviewer / Admin
          </button>
        </div>
      )}

      {feedback && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm flex items-center justify-between gap-4 ${
            feedback.kind === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-red-50 border-red-200 text-red-900'
          }`}
        >
          <span>{feedback.text}</span>
          <button type="button" onClick={() => setFeedback(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Evidence Renewal Table (F9) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Evidence Vault & Validity Renewal (R2 / R3)
          </h2>
          <span className="text-xs text-slate-500">Renewing EV-04 unblocks RFP-101 REQ-03</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-2.5 px-4">ID</th>
                <th className="py-2.5 px-4">Document</th>
                <th className="py-2.5 px-4">Version</th>
                <th className="py-2.5 px-4">Current Expiry</th>
                <th className="py-2.5 px-4">New Valid Until</th>
                <th className="py-2.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.evidence.map((ev) => {
                const expired = isEvidenceExpiredToday(ev);
                return (
                  <tr key={ev.id} className={expired ? 'bg-red-50/40' : ''}>
                    <td className="py-3 px-4 font-mono text-xs font-bold text-slate-900 whitespace-nowrap">
                      {ev.id}
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="font-semibold text-slate-900">{ev.title}</div>
                      <div className="text-slate-500">{ev.category}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {ev.version}
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      {expired ? (
                        <span className="inline-flex items-center gap-1 font-bold text-red-700">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          EXPIRED ({ev.validUntil})
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700 tabular-nums">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          {ev.validUntil}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <input
                        type="date"
                        value={dates[ev.id] || ev.validUntil}
                        onChange={(e) => setDates((d) => ({ ...d, [ev.id]: e.target.value }))}
                        className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg bg-white"
                        aria-label={`New expiry date for ${ev.id}`}
                      />
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleRenew(ev.id)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 ${
                          expired
                            ? 'bg-red-700 text-white hover:bg-red-800'
                            : 'bg-slate-900 text-white hover:bg-slate-800'
                        }`}
                      >
                        <RefreshCw className="w-3 h-3" />
                        <span>Renew</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Approval Queue */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Approval Queue ({queue.length} pending / drafted)
          </h2>
        </div>
        <div className="overflow-x-auto max-h-80 overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
              <tr className="text-slate-600 font-semibold">
                <th className="py-2.5 px-4">RFP / Code</th>
                <th className="py-2.5 px-4">Requirement</th>
                <th className="py-2.5 px-4">Citations</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Decision</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {queue.slice(0, 12).map((req) => (
                <tr key={req.id}>
                  <td className="py-2.5 px-4 font-mono font-semibold whitespace-nowrap">
                    {req.oppId} / {req.code}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 max-w-xs truncate">{req.text}</td>
                  <td className="py-2.5 px-4 font-mono text-slate-600">
                    {req.citationIds.join(', ') || 'none'}
                  </td>
                  <td className="py-2.5 px-4 capitalize font-medium text-amber-700">
                    {req.status}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => handleApproveItem(req.id)}
                      className="px-2.5 py-1 bg-emerald-600 text-white rounded font-medium hover:bg-emerald-700"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRejectItem(req.id)}
                      className="px-2.5 py-1 border border-slate-300 text-slate-700 rounded font-medium hover:bg-slate-50"
                    >
                      Return
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Memory Editor */}
        <form onSubmit={handleSaveMemory} className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Organisation Memory Editor</h2>
            <p className="text-xs text-slate-500">Sent with Agent 1 retrieval to shape drafting tone.</p>
          </div>
          <div className="space-y-3 text-xs">
            <label className="block">
              <span className="text-slate-700 font-medium">Organisation Name</span>
              <input
                type="text"
                value={orgName}
                onChange={(e) => setOrgName(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </label>
            <label className="block">
              <span className="text-slate-700 font-medium">Drafting Tone</span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as ToneOption)}
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="professional">professional</option>
                <option value="concise">concise</option>
                <option value="formal">formal</option>
                <option value="donor-focused">donor-focused</option>
              </select>
            </label>
            <label className="block">
              <span className="text-slate-700 font-medium">Launch Region</span>
              <input
                type="text"
                value={launchRegion}
                onChange={(e) => setLaunchRegion(e.target.value)}
                className="mt-1 w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </label>
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
          >
            Save memory
          </button>
        </form>

        {/* Confirmed Reset + AI Trace Snapshot */}
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-slate-900">Recent AI Traces ({state.aiTraces.length})</h2>
            {state.aiTraces.length === 0 ? (
              <p className="text-xs text-slate-500">No AI calls recorded yet in this browser.</p>
            ) : (
              <ul className="divide-y divide-slate-100 text-xs">
                {state.aiTraces.slice(0, 4).map((t) => (
                  <li key={t.runId} className="py-2 flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-900 capitalize">
                      {t.stage} · {t.mode === 'live_ai' ? t.model : 'Fallback'}
                    </span>
                    <span className="text-slate-500 tabular-nums">{t.latencyMs}ms · {formatDhakaTime(t.at)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="bg-white border border-red-200 rounded-xl p-5 space-y-3">
            <h2 className="text-sm font-semibold text-red-900">Confirmed Workspace Reset</h2>
            <p className="text-xs text-slate-600">
              Restores seed opportunities, expires EV-04 back to 2025-12-31, and clears comments and traces.
            </p>
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-red-700 border border-red-300 rounded-lg hover:bg-red-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset demo data…
              </button>
            ) : (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    setConfirmReset(false);
                    setFeedback({ kind: 'success', text: 'Demo workspace reset to initial synthetic seed.' });
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800"
                >
                  Confirm full reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
