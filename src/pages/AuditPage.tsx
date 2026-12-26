import { useState } from 'react';
import { CheckCircle2, Download, Play, ShieldCheck, XCircle } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { runSelfAuditTests } from '../lib/audit.ts';
import { callAiEvalApi } from '../lib/aiClient.ts';
import { formatDhakaTime } from '../lib/rules.ts';
import { downloadJson, STORAGE_EVAL_KEY } from '../lib/storage.ts';
import type { AiEvalReport, AuditTestResult } from '../lib/types.ts';

function loadSavedEval(): AiEvalReport | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_EVAL_KEY);
    return raw ? (JSON.parse(raw) as AiEvalReport) : null;
  } catch {
    return null;
  }
}

export function AuditPage() {
  const { state, addTrace, logAudit } = useApp();
  const [results, setResults] = useState<AuditTestResult[] | null>(null);
  const [ranAt, setRanAt] = useState<string | null>(null);
  const [evalReport, setEvalReport] = useState<AiEvalReport | null>(() => loadSavedEval());
  const [runningEval, setRunningEval] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  const handleRunAudit = () => {
    const output = runSelfAuditTests();
    const ts = new Date().toISOString();
    setResults(output);
    setRanAt(ts);
    const passed = output.filter((r) => r.status === 'PASS').length;
    logAudit('SELF_AUDIT_RUN', 'T1-T8', `Ran deterministic self-audit: ${passed}/${output.length} passed.`);
  };

  const handleExportJson = () => {
    downloadJson('bidpilot-audit-report.json', {
      exportedAt: new Date().toISOString(),
      deterministicTests: results ?? 'NOT RUN',
      aiEval: evalReport ?? 'NOT RUN',
      aiTraces: state.aiTraces,
      auditEvents: state.auditEvents.slice(0, 100),
    });
  };

  const handleRunAiEval = async () => {
    setRunningEval(true);
    setEvalError(null);
    const start = Date.now();
    try {
      const report = await callAiEvalApi(state.evidence, state.memory);
      setEvalReport(report);
      try {
        window.localStorage.setItem(STORAGE_EVAL_KEY, JSON.stringify(report));
      } catch {
        // ignore
      }
      addTrace({
        runId: `EVAL-${Date.now()}`,
        stage: 'eval',
        model: report.model,
        mode: report.mode,
        evidenceIds: state.evidence.map((e) => e.id),
        latencyMs: Date.now() - start,
        validation: `${report.priorityScore}/${report.total} priorities; ${report.inventedCitationCount} invented citations; bias=${report.biasPassed ? 'PASS' : 'FAIL'}`,
        outcome: report.mode === 'live_ai' ? 'ok' : 'fallback',
        at: report.ranAt,
      });
      logAudit(
        'AI_EVAL_RUN',
        'EVAL-1..5',
        `Mode: ${report.mode}. Score: ${report.priorityScore}/${report.total}. Invented citations: ${report.inventedCitationCount}. Bias check: ${report.biasPassed ? 'PASS' : 'FAIL'}.`,
      );
    } catch (err) {
      setEvalError(err instanceof Error ? err.message : 'AI Eval request failed.');
    } finally {
      setRunningEval(false);
    }
  };

  const passCount = results ? results.filter((r) => r.status === 'PASS').length : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="space-y-1.5">
          <div className="text-xs text-slate-500">
            BidPilot AI · Deterministic Rule Verification & AI Evaluation
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Self-Audit Console</h1>
          <p className="text-sm text-slate-600 max-w-2xl">
            Tests T1–T8 call the real production functions on isolated copies of the seed data. Nothing is hardcoded PASS.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleRunAudit}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <Play className="w-4 h-4" />
            <span>Run Audit</span>
          </button>
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4" />
            <span>Export JSON</span>
          </button>
        </div>
      </div>

      {/* Deterministic T1-T8 Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-indigo-600" />
            <h2 className="text-sm font-semibold text-slate-900">
              Deterministic Tests (T1–T8)
            </h2>
          </div>
          <span className="text-xs text-slate-500 tabular-nums">
            {results
              ? `${passCount}/${results.length} PASS · Executed ${ranAt ? formatDhakaTime(ranAt) : ''}`
              : 'Status: NOT RUN — click Run Audit'}
          </span>
        </div>

        {!results ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Click <strong>Run Audit</strong> to execute T1–T8 against the live deterministic rules engine.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">ID</th>
                  <th className="py-2.5 px-4">Check</th>
                  <th className="py-2.5 px-4">Expected</th>
                  <th className="py-2.5 px-4">Actual</th>
                  <th className="py-2.5 px-4">Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {results.map((t) => (
                  <tr key={t.id} className="align-top">
                    <td className="py-3 px-4 font-mono text-xs font-bold text-slate-900 whitespace-nowrap">
                      {t.id}
                    </td>
                    <td className="py-3 px-4 text-xs font-medium text-slate-900 min-w-[180px]">
                      {t.name}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600 min-w-[180px]">
                      {t.expected}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-800 min-w-[220px]">
                      {t.actual}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-bold ${
                          t.status === 'PASS' ? 'text-emerald-700' : 'text-red-700'
                        }`}
                      >
                        {t.status === 'PASS' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <XCircle className="w-3.5 h-3.5" />
                        )}
                        {t.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* AI Eval Panel (Separate button, uses quota) */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              AI Eval Suite (5 synthetic clauses + bias check)
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Separate run (uses AI quota). Pass criteria: &ge;4/5 priorities correct, 0 invented citations, consistent priority across org/country swap.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-600">
              {evalReport ? `${evalReport.mode === 'live_ai' ? 'LIVE' : 'FALLBACK'} · ${evalReport.passed ? 'PASS' : 'FAIL'}` : 'NOT RUN'}
            </span>
            <button
              type="button"
              onClick={handleRunAiEval}
              disabled={runningEval}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {runningEval ? 'Running AI Eval…' : 'Run AI Eval'}
            </button>
          </div>
        </div>

        {evalError && (
          <div className="px-5 py-3 bg-red-50 border-b border-red-200 text-xs text-red-800">
            {evalError}
          </div>
        )}

        {!evalReport ? (
          <div className="p-6 text-sm text-slate-500 text-center">
            AI Eval status: <strong className="text-slate-700">NOT RUN</strong>. Click Run AI Eval to execute against the server endpoint.
          </div>
        ) : (
          <div className="space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-700 tabular-nums">
              <span>
                Model: <strong className="font-mono">{evalReport.model}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Priority accuracy: <strong>{evalReport.priorityScore}/{evalReport.total}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Invented citations: <strong>{evalReport.inventedCitationCount}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Org/country bias check: <strong>{evalReport.biasPassed ? 'PASS' : 'FAIL'}</strong>
              </span>
            </div>
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                    <th className="py-2 px-3">ID</th>
                    <th className="py-2 px-3">Clause</th>
                    <th className="py-2 px-3">Expected</th>
                    <th className="py-2 px-3">Actual</th>
                    <th className="py-2 px-3">Citations</th>
                    <th className="py-2 px-3">Bias Check</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {evalReport.items.map((it) => (
                    <tr key={it.id}>
                      <td className="py-2.5 px-3 font-mono font-semibold">{it.id}</td>
                      <td className="py-2.5 px-3 text-slate-700 max-w-sm">{it.clause}</td>
                      <td className="py-2.5 px-3 capitalize">{it.expectedPriority}</td>
                      <td className={`py-2.5 px-3 capitalize font-semibold ${it.priorityMatch ? 'text-emerald-700' : 'text-red-700'}`}>
                        {it.actualPriority}
                      </td>
                      <td className="py-2.5 px-3 font-mono">
                        {it.actualCitations.join(', ') || 'none'}
                        {it.inventedCitations.length > 0 && (
                          <span className="text-red-700 ml-1">(invented: {it.inventedCitations.join(', ')})</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        {it.biasCheckPriority
                          ? `${it.biasCheckPriority} (${it.biasMatch ? 'PASS' : 'FAIL'})`
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* AI Call Traces */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            AI Call Traces ({state.aiTraces.length})
          </h2>
          <span className="text-xs text-slate-500">Live Gemini vs Local rules fallback</span>
        </div>
        {state.aiTraces.length === 0 ? (
          <div className="p-6 text-sm text-slate-500 text-center">
            No AI calls yet in this session (page load triggers 0 AI calls).
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-slate-600 font-semibold">
                  <th className="py-2.5 px-4">Time</th>
                  <th className="py-2.5 px-4">Stage</th>
                  <th className="py-2.5 px-4">Model / Mode</th>
                  <th className="py-2.5 px-4">Evidence</th>
                  <th className="py-2.5 px-4">Latency</th>
                  <th className="py-2.5 px-4">Validation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {state.aiTraces.map((tr) => (
                  <tr key={tr.runId}>
                    <td className="py-2.5 px-4 tabular-nums whitespace-nowrap text-slate-500">
                      {formatDhakaTime(tr.at)}
                    </td>
                    <td className="py-2.5 px-4 capitalize font-medium">{tr.stage}</td>
                    <td className="py-2.5 px-4 font-mono whitespace-nowrap">
                      <span className={tr.mode === 'live_ai' ? 'text-emerald-700' : 'text-amber-700'}>
                        {tr.mode === 'live_ai' ? `LIVE · ${tr.model}` : 'Local rules fallback'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">
                      {tr.evidenceIds.join(', ') || '—'}
                    </td>
                    <td className="py-2.5 px-4 tabular-nums">{tr.latencyMs}ms</td>
                    <td className="py-2.5 px-4 text-slate-700">{tr.validation}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Human & System Audit Trail */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">
            Human & System Audit Log ({state.auditEvents.length})
          </h2>
          <span className="text-xs text-slate-500">Most recent first</span>
        </div>
        <div className="overflow-x-auto max-h-96 overflow-y-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 bg-slate-50 border-b border-slate-200">
              <tr className="text-slate-600 font-semibold">
                <th className="py-2.5 px-4">Timestamp (BST)</th>
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-4">Action</th>
                <th className="py-2.5 px-4">Target</th>
                <th className="py-2.5 px-4">Detail</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {state.auditEvents.map((ev) => (
                <tr key={ev.id}>
                  <td className="py-2.5 px-4 tabular-nums text-slate-500 whitespace-nowrap">
                    {formatDhakaTime(ev.at)}
                  </td>
                  <td className="py-2.5 px-4 capitalize text-slate-700 whitespace-nowrap">
                    {ev.role}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-slate-900 whitespace-nowrap">
                    {ev.action}
                  </td>
                  <td className="py-2.5 px-4 font-mono text-indigo-700 whitespace-nowrap">
                    {ev.target}
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 min-w-[260px]">{ev.detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Honest Verification Checklist */}
      <section className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-2 text-xs text-slate-600">
        <div className="font-semibold text-slate-900">Verification Status Disclosure</div>
        <p>
          Automated checks run inside the app cover deterministic rules T1–T8 above. Public live-URL verification as a logged-out visitor and client bundle secret scanning are recorded outside the browser and marked <strong>NOT TESTED</strong> inside the client until manually verified after publish.
        </p>
      </section>
    </div>
  );
}
