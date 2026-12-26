import { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, Search, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { isEvidenceExpiredToday } from '../lib/rules.ts';
import { downloadJson } from '../lib/storage.ts';
import type { ToneOption } from '../lib/types.ts';

const TONE_OPTIONS: ToneOption[] = ['professional', 'concise', 'formal', 'donor-focused'];

export function DataPage() {
  const { state, updateMemory, resetDemoData } = useApp();
  const [query, setQuery] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const filteredEvidence = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return state.evidence;
    return state.evidence.filter(
      (ev) =>
        ev.id.toLowerCase().includes(q) ||
        ev.title.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q) ||
        ev.excerpt.toLowerCase().includes(q) ||
        ev.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [state.evidence, query]);

  const handleToneChange = (tone: ToneOption) => {
    updateMemory({ ...state.memory, tone });
    setSavedMsg(`Tone updated to "${tone}". The next generated draft will display "Tone used: ${tone}".`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="border-b border-slate-200 pb-6 space-y-1.5">
        <div className="text-xs text-slate-500">
          BidPilot AI · Knowledge Base, Memory, Schema & Retention
        </div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Data & Knowledge Base
        </h1>
        <p className="text-sm text-slate-600 max-w-2xl">
          Search verified synthetic evidence, inspect expiry dates, configure drafting memory, and export or delete all browser data.
        </p>
      </div>

      {savedMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 px-4 py-3 rounded-lg text-sm flex items-center justify-between gap-4">
          <span>{savedMsg}</span>
          <button type="button" onClick={() => setSavedMsg(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Memory Control (F8) */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Organisation Drafting Memory</h2>
            <p className="text-xs text-slate-600">
              Persists in this browser until edited or deleted. Sent alongside top 3 evidence excerpts when drafting.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">{state.memory.orgName}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-700 mr-1">Tone:</span>
          {TONE_OPTIONS.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => handleToneChange(t)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                state.memory.tone === t
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </section>

      {/* Evidence Search (F8) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Evidence Repository ({filteredEvidence.length} of {state.evidence.length})
            </h2>
            <p className="text-xs text-slate-500">
              Try searching &ldquo;water&rdquo;, &ldquo;solar&rdquo;, or &ldquo;tax&rdquo;.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search evidence by keyword or tag..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-indigo-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredEvidence.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No evidence matches &ldquo;{query}&rdquo;.
            </div>
          ) : (
            filteredEvidence.map((ev) => {
              const expired = isEvidenceExpiredToday(ev);
              return (
                <div key={ev.id} className="p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-indigo-600">{ev.id}</span>
                      <span aria-hidden="true">·</span>
                      <span>{ev.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{ev.version}</span>
                      {ev.issuerRef && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{ev.issuerRef}</span>
                        </>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900">{ev.title}</h3>
                    <p className="text-xs text-slate-600 max-w-3xl leading-relaxed">{ev.excerpt}</p>
                    <div className="text-[11px] text-slate-500">
                      Tags: {ev.tags.join(' · ')}
                    </div>
                  </div>
                  <div className="shrink-0 text-xs whitespace-nowrap">
                    {expired ? (
                      <span className="inline-flex items-center gap-1 font-bold text-red-700">
                        <AlertTriangle className="w-4 h-4" />
                        EXPIRED ({ev.validUntil})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700 tabular-nums">
                        <CheckCircle2 className="w-4 h-4" />
                        Valid until {ev.validUntil}
                      </span>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Schema, Lineage, Retention, Export & Delete */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Data Schema (Synthetic Demo)</h2>
          <dl className="divide-y divide-slate-100 text-xs">
            {[
              ['Opportunity', 'id, title, issuer, channel, dueAt, stage, outcome, contentHash, version'],
              ['Requirement', 'id, oppId, code, text, sourceQuote, priority, status, changed, owner, wordLimit, draft, citationIds'],
              ['Evidence', 'id, title, category, version, validUntil, tags, excerpt'],
              ['Comment', 'id, reqId, author, text, at'],
              ['Memory', 'orgName, tone, launchRegion'],
              ['AiTrace', 'runId, stage, model, evidenceIds, latencyMs, validation, outcome'],
              ['AuditEvent', 'at, role, action, target, detail'],
            ].map(([name, fields]) => (
              <div key={name} className="py-2">
                <dt className="font-mono font-semibold text-slate-900">{name}</dt>
                <dd className="text-slate-600 font-mono mt-0.5">{fields}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Lineage, Retention & Privacy Controls</h2>
          <ul className="text-xs text-slate-600 space-y-2 list-disc list-inside leading-relaxed">
            <li><strong>Synthetic only:</strong> all organisations, certificates, and project metrics are fictional demo fixtures.</li>
            <li><strong>Storage location:</strong> browser <code className="font-mono">localStorage</code> in this demo; deletable in one click below.</li>
            <li><strong>AI retrieval scope:</strong> only the top 3 matching evidence excerpts, memory, and rules R1–R8 are sent to Gemini — never the full database, comments, or audit log.</li>
            <li><strong>Production retention target:</strong> per-country data residency, 24-month default retention, explicit consent, export, and deletion on request.</li>
          </ul>
          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => downloadJson('bidpilot-workspace-export.json', state)}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" />
              Export all data (JSON)
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-red-700 border border-red-300 rounded-lg hover:bg-red-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete browser data
              </button>
            ) : (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetDemoData();
                    setConfirmDelete(false);
                    setSavedMsg('All browser data cleared and replaced with fresh synthetic seed.');
                  }}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800"
                >
                  Confirm delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-3 py-2 text-xs text-slate-600 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
