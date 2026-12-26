import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  applyAddendumToState,
  canApproveRequirement,
  canWaiveRequirement,
  checkSubmissionGate,
  computeTextHash,
  makeAuditEvent,
} from '../lib/rules.ts';
import { clearAllBrowserData, loadState, saveState } from '../lib/storage.ts';
import type {
  AiTrace,
  AppState,
  Channel,
  EvalWeights,
  Memory,
  Opportunity,
  OutcomeStatus,
  Priority,
  Requirement,
  Role,
  WorkflowStage,
} from '../lib/types.ts';
import type { ExtractedRequirementCandidate } from '../lib/agents.ts';

interface ActionResult {
  ok: boolean;
  message: string;
}

interface AppContextValue {
  state: AppState;
  recoveredNotice: string | null;
  dismissRecoveredNotice: () => void;
  setRole: (role: Role, reason?: string) => void;
  selectOpp: (oppId: string) => void;
  ingestOpportunity: (params: {
    title: string;
    issuer: string;
    channel: Channel;
    dueDays: number;
    briefText: string;
    extracted: ExtractedRequirementCandidate[];
    evalWeights: EvalWeights | null;
    injectionFlags: string[];
    trace: AiTrace;
  }) => ActionResult;
  updateRequirementDraft: (reqId: string, draft: string) => void;
  saveGeneratedDraft: (params: {
    reqId: string;
    draft: string;
    citationIds: string[];
    rationale: string;
    confidence: number;
    missingInfo: string[];
    abstain: boolean;
    toneUsed: string;
    mode: 'live_ai' | 'local_fallback';
    trace: AiTrace;
    removedCitations: string[];
  }) => void;
  approveRequirement: (reqId: string) => ActionResult;
  rejectRequirement: (reqId: string, reason: string) => ActionResult;
  waiveRequirement: (reqId: string, reason: string) => ActionResult;
  updateRequirementPriority: (reqId: string, priority: Priority) => void;
  assignOwner: (reqId: string, owner: string) => void;
  addComment: (reqId: string, text: string) => ActionResult;
  applyAddendum: (oppId: string, addendumText: string) => { changedCodes: string[]; addedCodes: string[] };
  submitOpportunity: (oppId: string) => ActionResult;
  advanceStage: (oppId: string, stage: WorkflowStage) => void;
  setOutcome: (oppId: string, outcome: OutcomeStatus) => void;
  renewEvidence: (evId: string, newValidUntil: string) => ActionResult;
  updateMemory: (memory: Memory) => void;
  addTrace: (trace: AiTrace) => void;
  logAudit: (action: string, target: string, detail: string) => void;
  resetDemoData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(() => loadState(), []);
  const [state, setState] = useState<AppState>(initial.state);
  const [recoveredNotice, setRecoveredNotice] = useState<string | null>(
    initial.recovered ? initial.recoveryReason || 'Recovered workspace from invalid localStorage.' : null,
  );

  useEffect(() => {
    saveState(state);
  }, [state]);

  const setRole = useCallback((role: Role, reason?: string) => {
    setState((prev) => ({
      ...prev,
      role,
      auditEvents: [
        makeAuditEvent(
          role,
          'ROLE_SWITCHED',
          'DEMO_ROLE',
          reason || `Switched active demo role to ${role === 'reviewer' ? 'Reviewer/Admin' : 'Writer'}.`,
        ),
        ...prev.auditEvents,
      ],
    }));
  }, []);

  const selectOpp = useCallback((oppId: string) => {
    setState((prev) => ({ ...prev, selectedOppId: oppId }));
  }, []);

  const ingestOpportunity = useCallback<AppContextValue['ingestOpportunity']>((params) => {
    const cleanText = params.briefText.trim();
    if (cleanText.length < 20) {
      return { ok: false, message: 'Brief text must be at least 20 characters.' };
    }
    const hash = computeTextHash(cleanText);
    let outcome: ActionResult = { ok: true, message: 'Opportunity ingested.' };

    setState((prev) => {
      const dup = prev.opportunities.find((o) => o.contentHash === hash);
      if (dup) {
        outcome = {
          ok: false,
          message: `Duplicate brief detected (matches ${dup.id}: ${dup.title}). No new rows added.`,
        };
        return {
          ...prev,
          selectedOppId: dup.id,
          aiTraces: [params.trace, ...prev.aiTraces],
          auditEvents: [
            makeAuditEvent(prev.role, 'INGEST_DUPLICATE_BLOCKED', dup.id, `Ignored duplicate brief hash ${hash}.`),
            ...prev.auditEvents,
          ],
        };
      }

      const nextNum = 101 + prev.opportunities.length;
      const oppId = `RFP-${nextNum}`;
      const due = new Date();
      due.setUTCDate(due.getUTCDate() + Math.max(1, params.dueDays));
      due.setUTCHours(11, 0, 0, 0);

      const newOpp: Opportunity = {
        id: oppId,
        title: params.title.trim() || `Ingested Tender ${oppId}`,
        issuer: params.issuer.trim() || 'External Issuer (synthetic)',
        channel: params.channel,
        dueAt: due.toISOString(),
        stage: 'Compliance matrix',
        outcome: 'none',
        contentHash: hash,
        version: 1,
        evalWeights: params.evalWeights,
        sourceText: cleanText,
      };

      const nowIso = new Date().toISOString();
      const newReqs: Requirement[] = params.extracted.map((c, idx) => ({
        id: `${oppId}-REQ-${String(idx + 1).padStart(2, '0')}`,
        oppId,
        code: c.code || `REQ-${String(idx + 1).padStart(2, '0')}`,
        text: c.text,
        sourceQuote: c.sourceQuote,
        priority: c.priority,
        status: 'pending',
        changed: false,
        owner: 'Unassigned',
        wordLimit: c.wordLimit,
        draft: '',
        citationIds: [],
        confidence: c.confidence,
        missingInfo: [],
        rationale: '',
        version: 1,
        updatedAt: nowIso,
      }));

      const injNote =
        params.injectionFlags.length > 0
          ? ` Flagged prompt injection phrases: ${params.injectionFlags.join(', ')}.`
          : '';
      outcome = {
        ok: true,
        message: `Created ${oppId} with ${newReqs.length} compliance requirement(s).${injNote}`,
      };

      return {
        ...prev,
        selectedOppId: oppId,
        opportunities: [newOpp, ...prev.opportunities],
        requirements: [...newReqs, ...prev.requirements],
        aiTraces: [params.trace, ...prev.aiTraces],
        auditEvents: [
          makeAuditEvent(
            prev.role,
            'RFP_INGESTED',
            oppId,
            `Ingested "${newOpp.title}" (${params.trace.mode === 'live_ai' ? 'Live Gemini' : 'Local rules fallback'}) -> ${newReqs.length} requirement(s).${injNote}`,
          ),
          ...prev.auditEvents,
        ],
      };
    });

    return outcome;
  }, []);

  const updateRequirementDraft = useCallback((reqId: string, draft: string) => {
    setState((prev) => ({
      ...prev,
      requirements: prev.requirements.map((r) =>
        r.id === reqId
          ? {
              ...r,
              draft,
              status: r.status === 'approved' ? 'drafted' : r.draft.trim() === '' && draft.trim() !== '' ? 'drafted' : r.status,
              version: r.version + 1,
              updatedAt: new Date().toISOString(),
            }
          : r,
      ),
    }));
  }, []);

  const saveGeneratedDraft = useCallback<AppContextValue['saveGeneratedDraft']>((params) => {
    setState((prev) => {
      const target = prev.requirements.find((r) => r.id === params.reqId);
      const removedNote =
        params.removedCitations.length > 0
          ? ` Removed invalid citation(s): ${params.removedCitations.join(', ')}.`
          : '';
      return {
        ...prev,
        requirements: prev.requirements.map((r) =>
          r.id === params.reqId
            ? {
                ...r,
                draft: params.draft,
                citationIds: params.citationIds,
                rationale: params.rationale,
                confidence: params.confidence,
                missingInfo: params.missingInfo,
                abstain: params.abstain,
                toneUsed: params.toneUsed,
                draftMode: params.mode,
                status: r.status === 'approved' ? 'drafted' : params.abstain ? 'pending' : 'drafted',
                version: r.version + 1,
                updatedAt: new Date().toISOString(),
              }
            : r,
        ),
        aiTraces: [params.trace, ...prev.aiTraces],
        auditEvents: [
          makeAuditEvent(
            prev.role,
            'DRAFT_GENERATED',
            target ? `${target.oppId}/${target.code}` : params.reqId,
            `Draft generated (${params.mode === 'live_ai' ? 'Live Gemini' : 'Local rules fallback'}, tone: ${params.toneUsed}, citations: [${params.citationIds.join(', ')}]).${removedNote}`,
          ),
          ...prev.auditEvents,
        ],
      };
    });
  }, []);

  const approveRequirement = useCallback((reqId: string): ActionResult => {
    let result: ActionResult = { ok: false, message: 'Requirement not found.' };
    setState((prev) => {
      const req = prev.requirements.find((r) => r.id === reqId);
      if (!req) return prev;
      const opp = prev.opportunities.find((o) => o.id === req.oppId);
      if (!opp) return prev;
      const check = canApproveRequirement(req, prev.evidence, opp.dueAt, prev.role);
      if (!check.ok) {
        result = { ok: false, message: check.reason || 'Approval blocked.' };
        return {
          ...prev,
          auditEvents: [
            makeAuditEvent(prev.role, 'APPROVAL_BLOCKED', `${opp.id}/${req.code}`, result.message),
            ...prev.auditEvents,
          ],
        };
      }
      result = { ok: true, message: `${req.code} approved.` };
      return {
        ...prev,
        requirements: prev.requirements.map((r) =>
          r.id === reqId
            ? {
                ...r,
                status: 'approved',
                changed: false,
                rejectionReason: undefined,
                version: r.version + 1,
                updatedAt: new Date().toISOString(),
              }
            : r,
        ),
        auditEvents: [
          makeAuditEvent(
            prev.role,
            'REQUIREMENT_APPROVED',
            `${opp.id}/${req.code}`,
            `Approved with citation(s) [${req.citationIds.join(', ')}].`,
          ),
          ...prev.auditEvents,
        ],
      };
    });
    return result;
  }, []);

  const rejectRequirement = useCallback((reqId: string, reason: string): ActionResult => {
    if (!reason.trim()) return { ok: false, message: 'Provide a written reason to send back to pending.' };
    let result: ActionResult = { ok: false, message: 'Requirement not found.' };
    setState((prev) => {
      if (prev.role !== 'reviewer') {
        result = { ok: false, message: 'Only Reviewer/Admin role can reject requirements.' };
        return prev;
      }
      const req = prev.requirements.find((r) => r.id === reqId);
      if (!req) return prev;
      result = { ok: true, message: `${req.code} returned to pending.` };
      return {
        ...prev,
        requirements: prev.requirements.map((r) =>
          r.id === reqId
            ? {
                ...r,
                status: 'pending',
                rejectionReason: reason.trim(),
                version: r.version + 1,
                updatedAt: new Date().toISOString(),
              }
            : r,
        ),
        auditEvents: [
          makeAuditEvent(prev.role, 'REQUIREMENT_REJECTED', `${req.oppId}/${req.code}`, `Returned to pending: ${reason.trim()}`),
          ...prev.auditEvents,
        ],
      };
    });
    return result;
  }, []);

  const waiveRequirement = useCallback((reqId: string, reason: string): ActionResult => {
    let result: ActionResult = { ok: false, message: 'Requirement not found.' };
    setState((prev) => {
      const req = prev.requirements.find((r) => r.id === reqId);
      if (!req) return prev;
      const opp = prev.opportunities.find((o) => o.id === req.oppId);
      if (!opp) return prev;
      const check = canWaiveRequirement(req, prev.evidence, opp.dueAt, prev.role, reason);
      if (!check.ok) {
        result = { ok: false, message: check.reason || 'Waiver blocked.' };
        return prev;
      }
      result = { ok: true, message: `${req.code} waived with documented reason.` };
      return {
        ...prev,
        requirements: prev.requirements.map((r) =>
          r.id === reqId
            ? {
                ...r,
                status: 'waived',
                waiverReason: reason.trim(),
                changed: false,
                version: r.version + 1,
                updatedAt: new Date().toISOString(),
              }
            : r,
        ),
        auditEvents: [
          makeAuditEvent(prev.role, 'REQUIREMENT_WAIVED', `${opp.id}/${req.code}`, `Waived: ${reason.trim()}`),
          ...prev.auditEvents,
        ],
      };
    });
    return result;
  }, []);

  const updateRequirementPriority = useCallback((reqId: string, priority: Priority) => {
    setState((prev) => {
      const req = prev.requirements.find((r) => r.id === reqId);
      if (!req) return prev;
      return {
        ...prev,
        requirements: prev.requirements.map((r) =>
          r.id === reqId ? { ...r, priority, updatedAt: new Date().toISOString() } : r,
        ),
        auditEvents: [
          makeAuditEvent(prev.role, 'PRIORITY_UPDATED', `${req.oppId}/${req.code}`, `Priority set to ${priority}.`),
          ...prev.auditEvents,
        ],
      };
    });
  }, []);

  const assignOwner = useCallback((reqId: string, owner: string) => {
    setState((prev) => {
      const req = prev.requirements.find((r) => r.id === reqId);
      if (!req) return prev;
      return {
        ...prev,
        requirements: prev.requirements.map((r) =>
          r.id === reqId ? { ...r, owner, updatedAt: new Date().toISOString() } : r,
        ),
        auditEvents: [
          makeAuditEvent(prev.role, 'OWNER_ASSIGNED', `${req.oppId}/${req.code}`, `Assigned owner to ${owner}.`),
          ...prev.auditEvents,
        ],
      };
    });
  }, []);

  const addComment = useCallback((reqId: string, text: string): ActionResult => {
    const clean = text.trim();
    if (!clean) return { ok: false, message: 'Comment cannot be empty.' };
    setState((prev) => {
      const req = prev.requirements.find((r) => r.id === reqId);
      const author = prev.role === 'reviewer' ? 'Reviewer (Demo Admin)' : 'Nabila R. (Writer)';
      return {
        ...prev,
        comments: [
          ...prev.comments,
          {
            id: `CMT-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            reqId,
            author,
            text: clean.slice(0, 600),
            at: new Date().toISOString(),
          },
        ],
        auditEvents: [
          makeAuditEvent(
            prev.role,
            'COMMENT_POSTED',
            req ? `${req.oppId}/${req.code}` : reqId,
            clean.slice(0, 140),
          ),
          ...prev.auditEvents,
        ],
      };
    });
    return { ok: true, message: 'Comment posted.' };
  }, []);

  const applyAddendum = useCallback((oppId: string, addendumText: string) => {
    let summary = { changedCodes: [] as string[], addedCodes: [] as string[] };
    setState((prev) => {
      const res = applyAddendumToState(prev, oppId, addendumText);
      summary = { changedCodes: res.changedCodes, addedCodes: res.addedCodes };
      return res.state;
    });
    return summary;
  }, []);

  const submitOpportunity = useCallback((oppId: string): ActionResult => {
    let result: ActionResult = { ok: false, message: 'Opportunity not found.' };
    setState((prev) => {
      const opp = prev.opportunities.find((o) => o.id === oppId);
      if (!opp) return prev;
      const reqs = prev.requirements.filter((r) => r.oppId === oppId);
      const gate = checkSubmissionGate(opp, reqs, prev.evidence);
      if (!gate.canSubmit) {
        result = {
          ok: false,
          message: `Submission blocked. Missing/blocked requirements: ${gate.blockingReqCodes.join(', ')}.`,
        };
        return {
          ...prev,
          auditEvents: [
            makeAuditEvent(prev.role, 'SUBMISSION_BLOCKED', oppId, result.message),
            ...prev.auditEvents,
          ],
        };
      }
      result = { ok: true, message: `${oppId} submitted successfully.` };
      return {
        ...prev,
        opportunities: prev.opportunities.map((o) =>
          o.id === oppId ? { ...o, stage: 'Submitted' } : o,
        ),
        auditEvents: [
          makeAuditEvent(prev.role, 'PROPOSAL_SUBMITTED', oppId, 'Passed deterministic submission gate and moved to Submitted stage.'),
          ...prev.auditEvents,
        ],
      };
    });
    return result;
  }, []);

  const advanceStage = useCallback((oppId: string, stage: WorkflowStage) => {
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) => (o.id === oppId ? { ...o, stage } : o)),
      auditEvents: [
        makeAuditEvent(prev.role, 'STAGE_CHANGED', oppId, `Stage moved to ${stage}.`),
        ...prev.auditEvents,
      ],
    }));
  }, []);

  const setOutcome = useCallback((oppId: string, outcome: OutcomeStatus) => {
    setState((prev) => ({
      ...prev,
      opportunities: prev.opportunities.map((o) =>
        o.id === oppId ? { ...o, stage: 'Outcome', outcome } : o,
      ),
      auditEvents: [
        makeAuditEvent(prev.role, 'OUTCOME_RECORDED', oppId, `Recorded bid outcome: ${outcome}.`),
        ...prev.auditEvents,
      ],
    }));
  }, []);

  const renewEvidence = useCallback((evId: string, newValidUntil: string): ActionResult => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(newValidUntil)) {
      return { ok: false, message: 'Enter a valid date (YYYY-MM-DD).' };
    }
    let result: ActionResult = { ok: false, message: 'Evidence not found.' };
    setState((prev) => {
      if (prev.role !== 'reviewer') {
        result = { ok: false, message: 'Only Reviewer/Admin role can renew evidence.' };
        return prev;
      }
      const ev = prev.evidence.find((e) => e.id === evId);
      if (!ev) return prev;
      const oldDate = ev.validUntil;
      const parts = ev.version.replace(/^v/, '').split('.');
      const nextVer = `v${parts[0] || 1}.${(Number(parts[1]) || 0) + 1}`;
      result = { ok: true, message: `${evId} renewed until ${newValidUntil} (${nextVer}).` };
      return {
        ...prev,
        evidence: prev.evidence.map((e) =>
          e.id === evId ? { ...e, validUntil: newValidUntil, version: nextVer } : e,
        ),
        auditEvents: [
          makeAuditEvent(
            prev.role,
            'EVIDENCE_RENEWED',
            evId,
            `Renewed ${ev.title} validity from ${oldDate} to ${newValidUntil} (${nextVer}).`,
          ),
          ...prev.auditEvents,
        ],
      };
    });
    return result;
  }, []);

  const updateMemory = useCallback((memory: Memory) => {
    setState((prev) => ({
      ...prev,
      memory: {
        orgName: memory.orgName.trim() || prev.memory.orgName,
        tone: memory.tone,
        launchRegion: memory.launchRegion.trim() || prev.memory.launchRegion,
      },
      auditEvents: [
        makeAuditEvent(
          prev.role,
          'MEMORY_UPDATED',
          'ORG_MEMORY',
          `Tone set to "${memory.tone}", org "${memory.orgName}", region "${memory.launchRegion}".`,
        ),
        ...prev.auditEvents,
      ],
    }));
  }, []);

  const addTrace = useCallback((trace: AiTrace) => {
    setState((prev) => ({ ...prev, aiTraces: [trace, ...prev.aiTraces] }));
  }, []);

  const logAudit = useCallback((action: string, target: string, detail: string) => {
    setState((prev) => ({
      ...prev,
      auditEvents: [makeAuditEvent(prev.role, action, target, detail), ...prev.auditEvents],
    }));
  }, []);

  const resetDemoData = useCallback(() => {
    const fresh = clearAllBrowserData();
    setState(fresh);
  }, []);

  const value: AppContextValue = {
    state,
    recoveredNotice,
    dismissRecoveredNotice: () => setRecoveredNotice(null),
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
    advanceStage,
    setOutcome,
    renewEvidence,
    updateMemory,
    addTrace,
    logAudit,
    resetDemoData,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
