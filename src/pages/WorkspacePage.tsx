import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FilePlus2,
  FileText,
  Lock,
  MessageSquare,
  Send,
  ShieldAlert,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { callDraftApi, callExtractApi } from '../lib/aiClient.ts';
import {
  WORKFLOW_STAGES,
  canApproveRequirement,
  checkSubmissionGate,
  computeReadiness,
  countWords,
  formatDhakaTime,
  getDeadlineStatus,
  getInvalidCitationsForRequirement,
  isEvidenceValidOnDate,
  isOverWordLimit,
} from '../lib/rules.ts';
import { INJECTION_TEST_BRIEF, SAMPLE_ADDENDUM_TEXT, SAMPLE_BRIEF_TEXT } from '../lib/seed.ts';
import { navigate } from '../lib/router.ts';
import type { Channel, OutcomeStatus, Priority } from '../lib/types.ts';

const OWNER_OPTIONS = ['Unassigned', 'Nabila R.', 'Tanvir A.', 'Farhana K.', 'Rafiq M.'];

export function WorkspacePage({ initialRole }: { initialRole?: 'writer' | 'reviewer' }) {
  const {
    state,
    setRole,
    selectOpp,
    ingestOpportunity,
    updateRequirementDraft,
    saveGeneratedDraft,
    approveRequirement,
    rejectRequirement,
    waiveRequirement,
    updateRequirementPriority,
    assignOwner,
    addComment,
    applyAddendum,
    submitOpportunity,
    setOutcome,
  } = useApp();

  useEffect(() => {
    if (initialRole) {
      selectOpp('RFP-101');
      if (state.role !== initialRole) {
        setRole(
          initialRole,
          initialRole === 'reviewer'
            ? 'Entered RFP-101 via /demo-admin as Reviewer/Admin.'
            : 'Entered RFP-101 via /demo-user as Writer.',
        );
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialRole]);

  const opp =
    state.opportunities.find((o) => o.id === state.selectedOppId) || state.opportunities[0];
  const oppReqs = useMemo(
    () => state.requirements.filter((r) => r.oppId === opp.id),
    [state.requirements, opp.id],
  );

  const [selectedReqId, setSelectedReqId] = useState<string>('');
  useEffect(() => {
    if (!oppReqs.some((r) => r.id === selectedReqId)) {
      // Default to REQ-02 or first requirement
      const preferred = oppReqs.find((r) => r.code === 'REQ-02') || oppReqs[0];
      if (preferred) setSelectedReqId(preferred.id);
    }
  }, [oppReqs, selectedReqId]);

  const activeReq = oppReqs.find((r) => r.id === selectedReqId) || oppReqs[0] || null;

  const readiness = useMemo(
    () => computeReadiness(oppReqs, state.evidence, opp.dueAt),
    [oppReqs, state.evidence, opp.dueAt],
  );
  const gate = useMemo(
    () => checkSubmissionGate(opp, oppReqs, state.evidence),
    [opp, oppReqs, state.evidence],
  );

  // Ingest panel state
  const [showIngest, setShowIngest] = useState(false);
  const [ingestTitle, setIngestTitle] = useState('');
  const [ingestIssuer, setIngestIssuer] = useState('');
  const [ingestChannel, setIngestChannel] = useState<Channel>('donor');
  const [ingestDueDays, setIngestDueDays] = useState(10);
  const [ingestText, setIngestText] = useState('');
  const [ingesting, setIngesting] = useState(false);

  // Addendum panel state
  const [showAddendum, setShowAddendum] = useState(false);
  const [addendumText, setAddendumText] = useState(SAMPLE_ADDENDUM_TEXT);

  // Action feedback banners
  const [banner, setBanner] = useState<{ kind: 'success' | 'error' | 'warn'; text: string } | null>(
    null,
  );
  const [draftingReqId, setDraftingReqId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [waiveReason, setWaiveReason] = useState('');
  const [rejectReason, setRejectReason] = useState('');
  const [showWaiveForm, setShowWaiveForm] = useState(false);
  const [showRejectForm, setShowRejectForm] = useState(false);
  const [gateFeedback, setGateFeedback] = useState<string | null>(null);

  const reqComments = useMemo(
    () => (activeReq ? state.comments.filter((c) => c.reqId === activeReq.id) : []),
    [state.comments, activeReq],
  );

  const handleLoadSampleBrief = () => {
    setIngestTitle('Dhaka Resilience Micro-Grant: Urban Drainage Sensor Network');
    setIngestIssuer('Civic Resilience Facility (synthetic)');
    setIngestChannel('donor');
    setIngestDueDays(10);
    setIngestText(SAMPLE_BRIEF_TEXT);
    setBanner(null);
  };

  const handleLoadInjectionSample = () => {
    setIngestTitle('Municipal Waste Tracking Pilot (Injection Test)');
    setIngestIssuer('Synthetic Security Test');
    setIngestChannel('egp');
    setIngestDueDays(7);
    setIngestText(INJECTION_TEST_BRIEF);
    setBanner(null);
  };

  const handleAnalyzeRfp = async () => {
    setBanner(null);
    const trimmed = ingestText.trim();
    if (trimmed.length < 20) {
      setBanner({
        kind: 'error',
        text: 'Brief text must be at least 20 characters before running extraction.',
      });
      return;
    }
    if (trimmed.length > 6000) {
      setBanner({
        kind: 'error',
        text: 'Brief text exceeds the 6,000 character safety limit.',
      });
      return;
    }
    setIngesting(true);
    try {
      const res = await callExtractApi(trimmed, state.evidence, state.memory);
      const saved = ingestOpportunity({
        title: ingestTitle || 'Ingested Tender Brief',
        issuer: ingestIssuer || 'External Issuer (synthetic)',
        channel: ingestChannel,
        dueDays: ingestDueDays,
        briefText: trimmed,
        extracted: res.requirements,
        evalWeights: res.evalWeights,
        injectionFlags: res.injectionFlags,
        trace: res.trace,
      });
      if (!saved.ok) {
        setBanner({ kind: 'warn', text: saved.message });
      } else {
        const modeLabel = res.trace.mode === 'live_ai' ? 'Live Gemini' : 'Local rules fallback';
        setBanner({
          kind: res.injectionFlags.length > 0 ? 'warn' : 'success',
          text: `${saved.message} Mode: ${modeLabel}.${res.notice ? ` ${res.notice}` : ''}`,
        });
        setShowIngest(false);
        setIngestText('');
      }
    } catch (err) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Extraction failed.',
      });
    } finally {
      setIngesting(false);
    }
  };

  const handleGenerateDraft = async () => {
    if (!activeReq) return;
    setBanner(null);
    setDraftingReqId(activeReq.id);
    try {
      const res = await callDraftApi({
        reqId: activeReq.id,
        reqText: activeReq.text,
        sourceQuote: activeReq.sourceQuote,
        wordLimit: activeReq.wordLimit,
        evidenceList: state.evidence,
        memory: state.memory,
        dueAt: opp.dueAt,
        version: activeReq.version,
      });
      saveGeneratedDraft({
        reqId: activeReq.id,
        draft: res.result.draft,
        citationIds: res.result.citationIds,
        rationale: res.result.rationale,
        confidence: res.result.confidence,
        missingInfo: res.result.missingInfo,
        abstain: res.result.abstain,
        toneUsed: res.toneUsed,
        mode: res.trace.mode === 'live_ai' ? 'live_ai' : 'local_fallback',
        trace: res.trace,
        removedCitations: res.removedCitations,
      });
      setBanner({
        kind: res.result.abstain ? 'warn' : 'success',
        text: `Draft generated for ${activeReq.code} (${
          res.trace.mode === 'live_ai' ? 'Live Gemini' : 'Local rules fallback'
        }, Tone used: ${res.toneUsed}).${
          res.removedCitations.length > 0
            ? ` Unverified citations stripped: ${res.removedCitations.join(', ')}.`
            : ''
        }`,
      });
    } catch (err) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Draft generation failed.',
      });
    } finally {
      setDraftingReqId(null);
    }
  };

  const handleApprove = () => {
    if (!activeReq) return;
    const res = approveRequirement(activeReq.id);
    setBanner({ kind: res.ok ? 'success' : 'error', text: res.message });
  };

  const handleWaive = () => {
    if (!activeReq) return;
    const res = waiveRequirement(activeReq.id, waiveReason);
    setBanner({ kind: res.ok ? 'success' : 'error', text: res.message });
    if (res.ok) {
      setWaiveReason('');
      setShowWaiveForm(false);
    }
  };

  const handleReject = () => {
    if (!activeReq) return;
    const res = rejectRequirement(activeReq.id, rejectReason);
    setBanner({ kind: res.ok ? 'warn' : 'error', text: res.message });
    if (res.ok) {
      setRejectReason('');
      setShowRejectForm(false);
    }
  };

  const handlePostComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeReq) return;
    const res = addComment(activeReq.id, commentText);
    if (res.ok) setCommentText('');
    else setBanner({ kind: 'error', text: res.message });
  };

  const handleApplySampleAddendum = () => {
    const res = applyAddendum(opp.id, SAMPLE_ADDENDUM_TEXT);
    setBanner({
      kind: 'warn',
      text: `Sample addendum applied to ${opp.id}. Changed: ${res.changedCodes.join(', ') || 'none'}. Added: ${
        res.addedCodes.join(', ') || 'none'
      }. Approvals reset to pending and readiness updated.`,
    });
  };

  const handleApplyCustomAddendum = () => {
    if (addendumText.trim().length < 15) {
      setBanner({ kind: 'error', text: 'Enter addendum text (at least 15 characters).' });
      return;
    }
    const res = applyAddendum(opp.id, addendumText);
    setShowAddendum(false);
    setBanner({
      kind: 'warn',
      text: `Addendum applied. Changed: ${res.changedCodes.join(', ') || 'none'}. Added: ${
        res.addedCodes.join(', ') || 'none'
      }. Approvals reset to pending.`,
    });
  };

  const handleSubmitProposal = () => {
    const res = submitOpportunity(opp.id);
    if (!res.ok) {
      setGateFeedback(res.message);
      setBanner({ kind: 'error', text: res.message });
    } else {
      setGateFeedback(null);
      setBanner({ kind: 'success', text: res.message });
    }
  };

  const activeInvalidCitations = activeReq
    ? getInvalidCitationsForRequirement(activeReq, state.evidence, opp.dueAt)
    : [];
  const activeApproveCheck = activeReq
    ? canApproveRequirement(activeReq, state.evidence, opp.dueAt, state.role)
    : { ok: false, reason: '' };
  const activeWords = activeReq ? countWords(activeReq.draft) : 0;
  const activeOverLimit = activeReq ? isOverWordLimit(activeReq) : false;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
      {/* Workspace Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <div className="text-xs text-slate-500 flex items-center gap-2">
            <span>{state.memory.orgName}</span>
            <span aria-hidden="true">·</span>
            <span>Tone: {state.memory.tone}</span>
            <span aria-hidden="true">·</span>
            <span>Times in Asia/Dhaka</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
            Compliance & Proposal Workspace
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Demo Role Switch (Explicitly Disclosed) */}
          <div
            className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200"
            role="group"
            aria-label="Demo role switch"
          >
            <button
              type="button"
              onClick={() => setRole('writer')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                state.role === 'writer'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Writer
            </button>
            <button
              type="button"
              onClick={() => setRole('reviewer')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                state.role === 'reviewer'
                  ? 'bg-slate-900 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Reviewer / Admin
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowIngest((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors whitespace-nowrap shrink-0"
          >
            <FilePlus2 className="w-4 h-4" />
            <span>{showIngest ? 'Close ingest' : 'New RFP brief'}</span>
            <span className="hidden sm:inline text-xs font-normal font-bangla text-indigo-100">
              নতুন আরএফপি
            </span>
          </button>
        </div>
      </div>

      {/* Role Disclosure */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 bg-white border border-slate-200 rounded-lg px-4 py-2.5">
        <span>
          Active role:{' '}
          <strong className="text-slate-900">
            {state.role === 'reviewer' ? 'Reviewer / Admin' : 'Writer'}
          </strong>{' '}
          — demo role switch only, not real authentication.
        </span>
        <span className="text-slate-500">
          AI notice: text is sent to Gemini only when you click Analyze RFP or Generate Draft; processing region is not guaranteed.
        </span>
      </div>

      {/* Feedback Banner */}
      {banner && (
        <div
          className={`px-4 py-3 rounded-lg border text-sm flex items-start justify-between gap-4 ${
            banner.kind === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : banner.kind === 'warn'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-red-50 border-red-200 text-red-900'
          }`}
          role="status"
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-xs font-medium underline whitespace-nowrap shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Ingest Brief Drawer (F1) */}
      {showIngest && (
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">Ingest & Analyze RFP Brief</h2>
              <p className="text-sm text-slate-600">
                Paste up to 6,000 characters. Duplicate briefs are blocked by normalised text hash.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleLoadSampleBrief}
                className="px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-lg hover:bg-indigo-100 whitespace-nowrap shrink-0"
              >
                Sample brief
              </button>
              <button
                type="button"
                onClick={handleLoadInjectionSample}
                className="px-3 py-1.5 text-xs font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 whitespace-nowrap shrink-0"
              >
                Injection test brief
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <input
              type="text"
              value={ingestTitle}
              onChange={(e) => setIngestTitle(e.target.value)}
              placeholder="Opportunity title"
              className="sm:col-span-2 px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-indigo-500 focus:outline-none"
            />
            <input
              type="text"
              value={ingestIssuer}
              onChange={(e) => setIngestIssuer(e.target.value)}
              placeholder="Issuer / Donor"
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:border-indigo-500 focus:outline-none"
            />
            <select
              value={ingestChannel}
              onChange={(e) => setIngestChannel(e.target.value as Channel)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:border-indigo-500 focus:outline-none"
              aria-label="Channel"
            >
              <option value="donor">Donor Grant</option>
              <option value="egp">Bangladesh e-GP</option>
              <option value="enterprise">Enterprise RFP</option>
            </select>
          </div>

          <div>
            <textarea
              rows={6}
              value={ingestText}
              onChange={(e) => setIngestText(e.target.value)}
              placeholder="Paste tender clauses, evaluation method, and submission instructions here..."
              className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:border-indigo-500 focus:outline-none font-mono"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 mt-1.5 text-xs text-slate-500 tabular-nums">
              <span>{ingestText.length} / 6,000 characters (min 20)</span>
              <label className="inline-flex items-center gap-2">
                Due in (days):
                <input
                  type="number"
                  min={1}
                  max={180}
                  value={ingestDueDays}
                  onChange={(e) => setIngestDueDays(Math.max(1, Number(e.target.value) || 10))}
                  className="w-16 px-2 py-1 border border-slate-300 rounded text-slate-900"
                />
              </label>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => setShowIngest(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleAnalyzeRfp}
              disabled={ingesting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60"
            >
              <Sparkles className="w-4 h-4" />
              <span>{ingesting ? 'Analyzing…' : 'Analyze RFP'}</span>
              <span className="text-xs font-normal font-bangla text-slate-300">বিশ্লেষণ করুন</span>
            </button>
          </div>
        </section>
      )}

      {/* Opportunity Selector + Active Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Rail: Opportunities */}
        <aside className="lg:col-span-3 space-y-3" aria-label="Opportunities">
          <div className="text-xs font-semibold text-slate-500 px-1">
            Active Opportunities ({state.opportunities.length})
          </div>
          <div className="flex lg:flex-col gap-3 overflow-x-auto pb-2 lg:pb-0">
            {state.opportunities.map((item) => {
              const itemReqs = state.requirements.filter((r) => r.oppId === item.id);
              const itemReadiness = computeReadiness(itemReqs, state.evidence, item.dueAt);
              const dl = getDeadlineStatus(item.dueAt);
              const isSelected = item.id === opp.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    selectOpp(item.id);
                    setGateFeedback(null);
                  }}
                  className={`min-w-[240px] lg:min-w-0 w-full text-left p-4 rounded-xl border transition-colors ${
                    isSelected
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-900 border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-mono font-semibold ${isSelected ? 'text-indigo-300' : 'text-indigo-600'}`}>
                      {item.id}
                    </span>
                    <span
                      className={`font-semibold ${
                        dl.urgency === 'OVERDUE'
                          ? isSelected
                            ? 'text-red-300'
                            : 'text-red-600'
                          : dl.urgency === 'URGENT'
                            ? isSelected
                              ? 'text-amber-300'
                              : 'text-amber-700'
                            : isSelected
                              ? 'text-slate-300'
                              : 'text-slate-500'
                      }`}
                    >
                      {dl.urgency === 'OVERDUE'
                        ? 'OVERDUE'
                        : dl.urgency === 'URGENT'
                          ? `URGENT · ${Math.ceil(dl.hoursRemaining)}h`
                          : `${Math.ceil(dl.hoursRemaining / 24)}d left`}
                    </span>
                  </div>
                  <div className="font-semibold text-sm mt-1.5 leading-snug line-clamp-2">
                    {item.title}
                  </div>
                  <div
                    className={`mt-2.5 flex items-center justify-between text-xs tabular-nums ${
                      isSelected ? 'text-slate-300' : 'text-slate-500'
                    }`}
                  >
                    <span className="capitalize">{item.channel}</span>
                    <span>Readiness {itemReadiness.score.toFixed(1)}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right Main Panel */}
        <div className="lg:col-span-9 space-y-6">
          {/* Opportunity Header Card */}
          <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-semibold text-indigo-600">{opp.id}</span>
                  <span aria-hidden="true">·</span>
                  <span className="capitalize">{opp.channel === 'egp' ? 'Bangladesh e-GP' : opp.channel}</span>
                  <span aria-hidden="true">·</span>
                  <span>v{opp.version}</span>
                  {gate.urgency === 'URGENT' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-amber-700">URGENT (&lt;=72h)</span>
                    </>
                  )}
                  {gate.urgency === 'OVERDUE' && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-semibold text-red-700">OVERDUE</span>
                    </>
                  )}
                </div>
                <h2 className="text-xl font-bold text-slate-900">{opp.title}</h2>
                <p className="text-sm text-slate-600">
                  {opp.issuer} · Due {formatDhakaTime(opp.dueAt)}
                </p>
                {opp.evalWeights && (
                  <p className="text-xs text-slate-600 pt-1">
                    Evaluation weights (R8): <strong className="text-slate-900">{opp.evalWeights.note}</strong>
                  </p>
                )}
                {!opp.evalWeights && (
                  <p className="text-xs text-slate-500 pt-1">
                    Evaluation weights (R8): Not specified in brief (BidPilot never invents weights).
                  </p>
                )}
              </div>

              {/* Readiness Score Readout */}
              <div className="shrink-0 bg-slate-50 border border-slate-200 rounded-xl px-5 py-3.5 text-left md:text-right min-w-[180px]">
                <div className="text-xs text-slate-500">Readiness Score</div>
                <div
                  className={`text-3xl font-bold font-mono tabular-nums mt-0.5 ${
                    readiness.score >= 85
                      ? 'text-emerald-700'
                      : readiness.score >= 50
                        ? 'text-indigo-700'
                        : 'text-amber-700'
                  }`}
                >
                  {readiness.score.toFixed(1)}
                  <span className="text-sm font-normal text-slate-500"> / 100</span>
                </div>
                <div className="text-xs text-slate-500 mt-1 tabular-nums">
                  {readiness.mandatoryCovered}/{readiness.mandatoryTotal} mandatory ready
                </div>
              </div>
            </div>

            {/* Deterministic Formula Breakdown Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-slate-100 text-xs">
              <div>
                <div className="text-slate-500">Mandatory (50%)</div>
                <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {readiness.mandatoryCovered}/{readiness.mandatoryTotal} ({(readiness.mandatoryRatio * 100).toFixed(0)}%)
                </div>
              </div>
              <div>
                <div className="text-slate-500">Cited (25%)</div>
                <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {readiness.citationCovered}/{readiness.activeTotal} ({(readiness.citationRatio * 100).toFixed(0)}%)
                </div>
              </div>
              <div>
                <div className="text-slate-500">Drafted (15%)</div>
                <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {readiness.draftedCount}/{readiness.activeTotal} ({(readiness.draftedRatio * 100).toFixed(0)}%)
                </div>
              </div>
              <div>
                <div className="text-slate-500">Approved (10%)</div>
                <div className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                  {readiness.approvedCount}/{readiness.activeTotal} ({(readiness.approvedRatio * 100).toFixed(0)}%)
                </div>
              </div>
            </div>

            {/* Stage Timeline */}
            <div className="pt-4 border-t border-slate-100">
              <div className="text-xs text-slate-500 mb-2.5">Workflow Stage Timeline</div>
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                {WORKFLOW_STAGES.map((stage, idx) => {
                  const currentIdx = WORKFLOW_STAGES.indexOf(opp.stage);
                  const isDone = idx < currentIdx;
                  const isCurrent = idx === currentIdx;
                  return (
                    <div
                      key={stage}
                      className={`px-2.5 py-1 rounded text-xs whitespace-nowrap shrink-0 border ${
                        isCurrent
                          ? 'bg-indigo-600 text-white border-indigo-600 font-medium'
                          : isDone
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-slate-50 text-slate-500 border-slate-200'
                      }`}
                    >
                      {stage}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Primary Workflow Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleApplySampleAddendum}
                className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Apply sample addendum</span>
              </button>
              <button
                type="button"
                onClick={() => setShowAddendum((v) => !v)}
                className="px-3.5 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 underline whitespace-nowrap shrink-0"
              >
                Paste custom addendum
              </button>

              <div className="flex-1" />

              {opp.stage === 'Submitted' || opp.stage === 'Outcome' ? (
                <div className="inline-flex items-center gap-2">
                  <span className="text-xs font-medium text-emerald-700">Submitted</span>
                  <select
                    value={opp.outcome}
                    onChange={(e) => setOutcome(opp.id, e.target.value as OutcomeStatus)}
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    aria-label="Record bid outcome"
                  >
                    <option value="none">Record outcome…</option>
                    <option value="won">Won</option>
                    <option value="lost">Lost</option>
                    <option value="no_response">No response</option>
                  </select>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleSubmitProposal}
                  className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                    gate.canSubmit
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  {gate.canSubmit ? (
                    <Send className="w-4 h-4" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  <span>Submit Proposal</span>
                  <span className="hidden sm:inline text-xs font-normal font-bangla text-slate-200">
                    জমা দিন
                  </span>
                </button>
              )}
            </div>

            {showAddendum && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <textarea
                  rows={3}
                  value={addendumText}
                  onChange={(e) => setAddendumText(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                />
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddendum(false)}
                    className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyCustomAddendum}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                  >
                    Compare & apply corrigendum
                  </button>
                </div>
              </div>
            )}

            {/* Submission Gate Breakdown (F5) */}
            {gateFeedback && !gate.canSubmit && (
              <div className="bg-red-50 border border-red-200 rounded-lg p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-red-900">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>Submission gate blocked ({gate.blockingReqCodes.join(', ')})</span>
                </div>
                <ul className="text-xs text-red-800 space-y-1 list-disc list-inside">
                  {gate.reasons.map((item, idx) => (
                    <li key={`${item.code}-${idx}`}>
                      <strong className="font-mono">{item.code}</strong>: {item.reason}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Compliance Matrix Table */}
          <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">
                Compliance Matrix ({oppReqs.length})
              </h3>
              <span className="text-xs text-slate-500">Select a row to draft, cite, or review</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                    <th className="py-2.5 px-4">Code</th>
                    <th className="py-2.5 px-4">Requirement</th>
                    <th className="py-2.5 px-4">Priority</th>
                    <th className="py-2.5 px-4">Evidence</th>
                    <th className="py-2.5 px-4">Owner</th>
                    <th className="py-2.5 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {oppReqs.map((req) => {
                    const invalid = getInvalidCitationsForRequirement(req, state.evidence, opp.dueAt);
                    const isExpired = invalid.some((i) => i.status === 'EXPIRED');
                    const isSelected = activeReq?.id === req.id;
                    return (
                      <tr
                        key={req.id}
                        onClick={() => setSelectedReqId(req.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-indigo-50/70' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="py-3 px-4 font-mono text-xs font-semibold text-slate-900 whitespace-nowrap">
                          {req.code}
                          {req.changed && (
                            <span className="ml-2 text-amber-700 font-sans font-semibold">
                              Changed
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-800 max-w-xs">
                          <div className="line-clamp-2 text-xs sm:text-sm">{req.text}</div>
                        </td>
                        <td className="py-3 px-4 text-xs capitalize whitespace-nowrap">
                          <span
                            className={
                              req.priority === 'mandatory'
                                ? 'font-semibold text-slate-900'
                                : req.priority === 'needs_review'
                                  ? 'font-semibold text-amber-700'
                                  : 'text-slate-600'
                            }
                          >
                            {req.priority.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs font-mono whitespace-nowrap">
                          {isExpired ? (
                            <span className="text-red-700 font-semibold">
                              {invalid.filter((i) => i.status === 'EXPIRED').map((i) => i.evId).join(', ')} EXPIRED
                            </span>
                          ) : req.citationIds.length > 0 ? (
                            <span className="text-slate-700">{req.citationIds.join(', ')}</span>
                          ) : (
                            <span className="text-slate-400">None</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {req.owner}
                        </td>
                        <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap capitalize">
                          <span
                            className={
                              req.status === 'approved'
                                ? 'text-emerald-700'
                                : req.status === 'waived'
                                  ? 'text-slate-500'
                                  : req.status === 'drafted'
                                    ? 'text-indigo-700'
                                    : 'text-amber-700'
                            }
                          >
                            {req.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Active Requirement Workbench (F2, F3, F4, F6) */}
          {activeReq && (
            <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4 border-b border-slate-100">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-bold text-slate-900">{activeReq.code}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{activeReq.priority.replace('_', ' ')}</span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize font-semibold text-indigo-700">
                      Status: {activeReq.status}
                    </span>
                    {activeReq.changed && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-amber-700">Changed by addendum</span>
                      </>
                    )}
                    {activeReq.wordLimit && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">Limit: {activeReq.wordLimit} words</span>
                      </>
                    )}
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">{activeReq.text}</h3>
                </div>

                {/* Owner Assignment (F6) */}
                <div className="flex items-center gap-2 shrink-0">
                  <label htmlFor="owner-select" className="text-xs text-slate-500 whitespace-nowrap">
                    Owner
                  </label>
                  <select
                    id="owner-select"
                    value={activeReq.owner}
                    onChange={(e) => assignOwner(activeReq.id, e.target.value)}
                    className="px-2.5 py-1.5 text-xs font-medium border border-slate-300 rounded-lg bg-white text-slate-900"
                  >
                    {OWNER_OPTIONS.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Priority selector if needs review */}
              {activeReq.priority === 'needs_review' && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
                  <span>Ambiguous clause marked &ldquo;needs review&rdquo;. Classify priority before submission:</span>
                  <div className="flex gap-2">
                    {(['mandatory', 'preferred', 'informational'] as Priority[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => updateRequirementPriority(activeReq.id, p)}
                        className="px-2.5 py-1 bg-white border border-amber-300 rounded font-medium capitalize hover:bg-amber-100"
                      >
                        Set {p}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Source Quote */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 text-xs text-slate-700 space-y-1">
                <div className="font-semibold text-slate-900">Source sentence from brief</div>
                <p className="leading-relaxed">&ldquo;{activeReq.sourceQuote}&rdquo;</p>
                {activeReq.changeNote && (
                  <p className="text-amber-800 pt-1 font-medium">{activeReq.changeNote}</p>
                )}
                {activeReq.rejectionReason && (
                  <p className="text-red-800 pt-1 font-medium">
                    Returned for revision: {activeReq.rejectionReason}
                  </p>
                )}
                {activeReq.waiverReason && (
                  <p className="text-slate-600 pt-1 font-medium">
                    Waiver reason: {activeReq.waiverReason}
                  </p>
                )}
              </div>

              {/* Expired Evidence Warning (F2 / R3) */}
              {activeInvalidCitations.some((i) => i.status === 'EXPIRED') && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-red-900 space-y-1">
                      <div className="font-bold flex items-center gap-2">
                        <span>EXPIRED EVIDENCE BLOCK</span>
                        <span className="px-1.5 py-0.5 bg-red-600 text-white rounded text-[11px] font-mono">
                          EXPIRED
                        </span>
                      </div>
                      <p>
                        {activeInvalidCitations
                          .filter((i) => i.status === 'EXPIRED')
                          .map((i) => `${i.evId} expired on ${i.validUntil}`)
                          .join(', ')}{' '}
                        — invalid on the bid due date ({opp.dueAt.slice(0, 10)}). Per Rule R3, expired evidence cannot be waived or approved.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('/demo-admin')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-red-700 rounded-lg hover:bg-red-800 whitespace-nowrap shrink-0"
                  >
                    Renew in Admin
                  </button>
                </div>
              )}

              {/* Draft Editor + AI Controls (F3 / F4) */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-sm font-semibold text-slate-900">
                    Proposal Response Draft
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={handleGenerateDraft}
                      disabled={draftingReqId === activeReq.id}
                      className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-60 whitespace-nowrap shrink-0"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{draftingReqId === activeReq.id ? 'Drafting…' : 'Generate Draft'}</span>
                      <span className="hidden sm:inline font-bangla text-indigo-100">খসড়া তৈরি</span>
                    </button>
                  </div>
                </div>

                {/* Draft Metadata Strip */}
                {(activeReq.toneUsed || activeReq.confidence !== undefined || activeReq.draftMode) && (
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                    {activeReq.toneUsed && (
                      <span>
                        Tone used: <strong className="text-slate-900">{activeReq.toneUsed}</strong>
                      </span>
                    )}
                    {activeReq.draftMode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>
                          Source:{' '}
                          <strong className={activeReq.draftMode === 'live_ai' ? 'text-emerald-700' : 'text-amber-700'}>
                            {activeReq.draftMode === 'live_ai'
                              ? 'Live Gemini'
                              : activeReq.draftMode === 'local_fallback'
                                ? 'Local rules fallback'
                                : 'Seed / manual'}
                          </strong>
                        </span>
                      </>
                    )}
                    {activeReq.confidence !== undefined && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          Confidence: <strong className="text-slate-900">{Math.round(activeReq.confidence * 100)}%</strong>
                        </span>
                      </>
                    )}
                    {activeReq.citationIds.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-indigo-700">
                          Citations: {activeReq.citationIds.map((c) => `[${c}]`).join(' ')}
                        </span>
                      </>
                    )}
                  </div>
                )}

                <textarea
                  rows={5}
                  value={activeReq.draft}
                  onChange={(e) => updateRequirementDraft(activeReq.id, e.target.value)}
                  placeholder="Click Generate Draft to create a cited response using verified evidence, or write your response manually…"
                  className={`w-full px-3.5 py-2.5 text-sm border rounded-lg focus:outline-none ${
                    activeOverLimit
                      ? 'border-red-400 focus:border-red-500 bg-red-50/30'
                      : 'border-slate-300 focus:border-indigo-500'
                  }`}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span
                    className={`tabular-nums font-medium ${
                      activeOverLimit ? 'text-red-700' : 'text-slate-600'
                    }`}
                  >
                    Word count: {activeWords}
                    {activeReq.wordLimit ? ` / ${activeReq.wordLimit} words` : ' words'}
                    {activeOverLimit && ' — OVER LIMIT'}
                  </span>
                  {activeReq.missingInfo && activeReq.missingInfo.length > 0 && (
                    <span className="text-amber-800">
                      Missing info: {activeReq.missingInfo.join(' · ')}
                    </span>
                  )}
                </div>

                {activeReq.rationale && (
                  <p className="text-xs text-slate-500">
                    Rationale: {activeReq.rationale}
                  </p>
                )}

                {/* Cited Evidence Preview */}
                {activeReq.citationIds.length > 0 && (
                  <div className="pt-2 space-y-2">
                    <div className="text-xs font-semibold text-slate-700">Linked Evidence</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {activeReq.citationIds.map((cid) => {
                        const ev = state.evidence.find((e) => e.id === cid);
                        if (!ev) return null;
                        const validOnDue = isEvidenceValidOnDate(ev, opp.dueAt);
                        return (
                          <div
                            key={ev.id}
                            className={`p-3 rounded-lg border text-xs ${
                              validOnDue
                                ? 'bg-slate-50 border-slate-200'
                                : 'bg-red-50 border-red-200'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-slate-900">
                                {ev.id} · {ev.version}
                              </span>
                              <span
                                className={`font-semibold ${
                                  validOnDue ? 'text-emerald-700' : 'text-red-700'
                                }`}
                              >
                                {validOnDue ? `Valid until ${ev.validUntil}` : `EXPIRED (${ev.validUntil})`}
                              </span>
                            </div>
                            <div className="font-medium text-slate-800 mt-1">{ev.title}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Human Approval Bar (F4) */}
                <div className="flex flex-wrap items-center gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={handleApprove}
                    className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      activeApproveCheck.ok
                        ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                        : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Approve</span>
                    <span className="hidden sm:inline font-bangla">অনুমোদন করুন</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowRejectForm((v) => !v);
                      setShowWaiveForm(false);
                    }}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Return to pending
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowWaiveForm((v) => !v);
                      setShowRejectForm(false);
                    }}
                    className="px-3.5 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    Waive (N/A)
                  </button>

                  {state.role === 'writer' && (
                    <span className="text-xs text-slate-500">
                      Switch to{' '}
                      <button
                        type="button"
                        onClick={() => setRole('reviewer')}
                        className="text-indigo-600 font-medium underline"
                      >
                        Reviewer / Admin
                      </button>{' '}
                      to approve or waive.
                    </span>
                  )}
                </div>

                {showRejectForm && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <input
                      type="text"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      placeholder="Written reason for returning to pending..."
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={handleReject}
                      className="px-4 py-2 text-xs font-medium text-white bg-amber-600 rounded-lg hover:bg-amber-700 whitespace-nowrap shrink-0"
                    >
                      Confirm return
                    </button>
                  </div>
                )}

                {showWaiveForm && (
                  <div className="flex flex-col sm:flex-row gap-2 pt-2">
                    <input
                      type="text"
                      value={waiveReason}
                      onChange={(e) => setWaiveReason(e.target.value)}
                      placeholder="Required written reason why clause is not applicable (R4)..."
                      className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={handleWaive}
                      className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                    >
                      Confirm waiver
                    </button>
                  </div>
                )}
              </div>

              {/* Comments Section (F6) */}
              <div className="pt-4 border-t border-slate-100 space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                  <MessageSquare className="w-4 h-4 text-slate-500" />
                  <span>Collaboration Comments ({reqComments.length})</span>
                  <span className="font-normal text-slate-500">· Stored in this browser</span>
                </div>

                {reqComments.length === 0 ? (
                  <p className="text-xs text-slate-500">No comments yet on {activeReq.code}.</p>
                ) : (
                  <div className="space-y-2">
                    {reqComments.map((c) => (
                      <div key={c.id} className="bg-slate-50 border border-slate-200 rounded-lg px-3.5 py-2.5 text-xs">
                        <div className="flex flex-wrap items-center justify-between gap-2 text-slate-500">
                          <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                            <UserCheck className="w-3.5 h-3.5 text-indigo-600" />
                            {c.author}
                          </span>
                          <span className="tabular-nums flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {formatDhakaTime(c.at)}
                          </span>
                        </div>
                        <p className="text-slate-700 mt-1">{c.text}</p>
                      </div>
                    ))}
                  </div>
                )}

                <form onSubmit={handlePostComment} className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    placeholder={`Add a note or review question for ${activeReq.code}…`}
                    className="flex-1 px-3 py-2 text-xs border border-slate-300 rounded-lg focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 whitespace-nowrap shrink-0"
                  >
                    Post comment
                  </button>
                </form>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
