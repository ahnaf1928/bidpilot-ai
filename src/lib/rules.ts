import type {
  AppState,
  AuditEvent,
  Evidence,
  Opportunity,
  ReadinessBreakdown,
  Requirement,
  Role,
  SubmissionGateResult,
  WorkflowStage,
} from './types.ts';

export const WORKFLOW_STAGES: WorkflowStage[] = [
  'Intake',
  'Bid/No-bid',
  'Compliance matrix',
  'Assign owners',
  'Draft',
  'Review',
  'Submission gate',
  'Submitted',
  'Outcome',
];

export const DHAKA_TZ = 'Asia/Dhaka';

export function formatDhakaTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      timeZone: DHAKA_TZ,
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date(iso)) + ' (BST)';
  } catch {
    return iso;
  }
}

export function toDhakaDateString(isoOrDate: string): string {
  try {
    if (/^\d{4}-\d{2}-\d{2}$/.test(isoOrDate)) return isoOrDate;
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: DHAKA_TZ,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(new Date(isoOrDate));
    const y = parts.find((p) => p.type === 'year')?.value ?? '2026';
    const m = parts.find((p) => p.type === 'month')?.value ?? '01';
    const d = parts.find((p) => p.type === 'day')?.value ?? '01';
    return `${y}-${m}-${d}`;
  } catch {
    return isoOrDate.slice(0, 10);
  }
}

/**
 * R3: Evidence must be valid on the BID DUE DATE, not only today.
 */
export function isEvidenceValidOnDate(ev: Evidence, dueAtIso: string): boolean {
  const dueDate = toDhakaDateString(dueAtIso);
  return ev.validUntil >= dueDate;
}

export function isEvidenceExpiredToday(ev: Evidence, nowIso: string = new Date().toISOString()): boolean {
  const today = toDhakaDateString(nowIso);
  return ev.validUntil < today;
}

export function getEvidenceByIds(evidenceList: Evidence[], ids: string[]): Evidence[] {
  const map = new Map(evidenceList.map((e) => [e.id, e]));
  return ids.map((id) => map.get(id)).filter((e): e is Evidence => Boolean(e));
}

export function getInvalidCitationsForRequirement(
  req: Requirement,
  evidenceList: Evidence[],
  dueAtIso: string,
): { evId: string; status: 'MISSING' | 'EXPIRED'; validUntil?: string }[] {
  const map = new Map(evidenceList.map((e) => [e.id, e]));
  const issues: { evId: string; status: 'MISSING' | 'EXPIRED'; validUntil?: string }[] = [];
  for (const cid of req.citationIds) {
    const ev = map.get(cid);
    if (!ev) {
      issues.push({ evId: cid, status: 'MISSING' });
    } else if (!isEvidenceValidOnDate(ev, dueAtIso)) {
      issues.push({ evId: cid, status: 'EXPIRED', validUntil: ev.validUntil });
    }
  }
  return issues;
}

export function hasExpiredEvidence(
  req: Requirement,
  evidenceList: Evidence[],
  dueAtIso: string,
): boolean {
  return getInvalidCitationsForRequirement(req, evidenceList, dueAtIso).some((i) => i.status === 'EXPIRED');
}

export function hasValidEvidence(
  req: Requirement,
  evidenceList: Evidence[],
  dueAtIso: string,
): boolean {
  if (req.citationIds.length === 0) return false;
  const map = new Map(evidenceList.map((e) => [e.id, e]));
  const validItems = req.citationIds.map((id) => map.get(id)).filter((e): e is Evidence => Boolean(e));
  if (validItems.length === 0) return false;
  return validItems.every((ev) => isEvidenceValidOnDate(ev, dueAtIso));
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function isOverWordLimit(req: Requirement): boolean {
  if (req.wordLimit === null || req.wordLimit <= 0) return false;
  return countWords(req.draft) > req.wordLimit;
}

/**
 * Deterministic Readiness score (0-100, 1 decimal).
 * M = mandatory requirements, A = all non-informational requirements.
 * Readiness = 100 * (0.50 MandatoryCovered + 0.25 CitationCoverage + 0.15 Drafted + 0.10 Approved).
 * Empty denominator = 0.
 */
export function computeReadiness(
  requirements: Requirement[],
  evidenceList: Evidence[],
  dueAtIso: string,
): ReadinessBreakdown {
  const mandatory = requirements.filter((r) => r.priority === 'mandatory');
  const active = requirements.filter((r) => r.priority !== 'informational');

  const isWaived = (r: Requirement) => r.status === 'waived' && Boolean(r.waiverReason?.trim());

  const mandatoryCovered = mandatory.filter((r) => {
    if (isWaived(r)) return !hasExpiredEvidence(r, evidenceList, dueAtIso);
    return r.status === 'approved' && hasValidEvidence(r, evidenceList, dueAtIso);
  }).length;

  const citationCovered = active.filter((r) => {
    if (isWaived(r)) return !hasExpiredEvidence(r, evidenceList, dueAtIso);
    return hasValidEvidence(r, evidenceList, dueAtIso);
  }).length;

  const draftedCount = active.filter((r) => {
    if (isWaived(r)) return true;
    return r.draft.trim().length > 0;
  }).length;

  const approvedCount = active.filter((r) => {
    if (isWaived(r)) return !hasExpiredEvidence(r, evidenceList, dueAtIso);
    if (r.status !== 'approved') return false;
    if (r.priority === 'mandatory') return hasValidEvidence(r, evidenceList, dueAtIso);
    return !hasExpiredEvidence(r, evidenceList, dueAtIso);
  }).length;

  const mandatoryRatio = mandatory.length > 0 ? mandatoryCovered / mandatory.length : 0;
  const citationRatio = active.length > 0 ? citationCovered / active.length : 0;
  const draftedRatio = active.length > 0 ? draftedCount / active.length : 0;
  const approvedRatio = active.length > 0 ? approvedCount / active.length : 0;

  const raw = 100 * (0.5 * mandatoryRatio + 0.25 * citationRatio + 0.15 * draftedRatio + 0.1 * approvedRatio);
  const score = Math.round(raw * 10) / 10;

  return {
    score,
    mandatoryTotal: mandatory.length,
    mandatoryCovered,
    mandatoryRatio,
    activeTotal: active.length,
    citationCovered,
    citationRatio,
    draftedCount,
    draftedRatio,
    approvedCount,
    approvedRatio,
  };
}

/**
 * R6: Time urgency and deadline check in Asia/Dhaka.
 */
export function getDeadlineStatus(
  dueAtIso: string,
  nowMs: number = Date.now(),
): { urgency: 'OVERDUE' | 'URGENT' | 'NORMAL'; hoursRemaining: number; isLate: boolean } {
  const diffMs = new Date(dueAtIso).getTime() - nowMs;
  const hoursRemaining = Math.round((diffMs / 3600000) * 10) / 10;
  if (diffMs <= 0) {
    return { urgency: 'OVERDUE', hoursRemaining, isLate: true };
  }
  if (hoursRemaining <= 72) {
    return { urgency: 'URGENT', hoursRemaining, isLate: false };
  }
  return { urgency: 'NORMAL', hoursRemaining, isLate: false };
}

/**
 * Deterministic submission gate (R1, R3, R4, R6, R7).
 */
export function checkSubmissionGate(
  opp: Opportunity,
  requirements: Requirement[],
  evidenceList: Evidence[],
  nowMs: number = Date.now(),
): SubmissionGateResult {
  const deadline = getDeadlineStatus(opp.dueAt, nowMs);
  const reasons: { code: string; reason: string }[] = [];

  if (deadline.isLate) {
    reasons.push({ code: 'DEADLINE', reason: `Submission deadline passed (${formatDhakaTime(opp.dueAt)}). Late bids are blocked.` });
  }

  const mandatory = requirements.filter((r) => r.priority === 'mandatory');
  for (const req of mandatory) {
    const expired = getInvalidCitationsForRequirement(req, evidenceList, opp.dueAt);
    if (expired.some((i) => i.status === 'EXPIRED')) {
      const expIds = expired.filter((i) => i.status === 'EXPIRED').map((i) => i.evId).join(', ');
      reasons.push({ code: req.code, reason: `Expired evidence on bid due date (${expIds}). Must be renewed before submission.` });
    } else if (expired.some((i) => i.status === 'MISSING')) {
      reasons.push({ code: req.code, reason: `References missing evidence ID.` });
    } else if (req.status === 'waived') {
      if (!req.waiverReason?.trim()) {
        reasons.push({ code: req.code, reason: `Waived without a written reason.` });
      }
    } else if (req.status !== 'approved') {
      reasons.push({ code: req.code, reason: `Status is "${req.status}" — Reviewer approval required.` });
    } else if (!hasValidEvidence(req, evidenceList, opp.dueAt)) {
      reasons.push({ code: req.code, reason: `Missing verified, valid evidence citation.` });
    }
    if (isOverWordLimit(req)) {
      reasons.push({ code: req.code, reason: `Draft exceeds word limit (${countWords(req.draft)} / ${req.wordLimit} words).` });
    }
  }

  const needsReview = requirements.filter((r) => r.priority === 'needs_review');
  for (const req of needsReview) {
    reasons.push({ code: req.code, reason: `Ambiguous priority marked "needs review" — classify before submission.` });
  }

  const blockingReqCodes = Array.from(new Set(reasons.map((r) => r.code)));
  return {
    canSubmit: reasons.length === 0 && !deadline.isLate,
    isLate: deadline.isLate,
    urgency: deadline.urgency,
    hoursRemaining: deadline.hoursRemaining,
    blockingReqCodes,
    reasons,
  };
}

export function canApproveRequirement(
  req: Requirement,
  evidenceList: Evidence[],
  dueAtIso: string,
  role: Role,
): { ok: boolean; reason?: string } {
  if (role !== 'reviewer') {
    return { ok: false, reason: 'Only Reviewer/Admin role can approve requirements. Switch to Reviewer mode.' };
  }
  const issues = getInvalidCitationsForRequirement(req, evidenceList, dueAtIso);
  const expired = issues.filter((i) => i.status === 'EXPIRED');
  if (expired.length > 0) {
    return {
      ok: false,
      reason: `Cannot approve: evidence ${expired.map((i) => `${i.evId} (expired ${i.validUntil})`).join(', ')} is invalid on the bid due date.`,
    };
  }
  if (issues.some((i) => i.status === 'MISSING')) {
    return { ok: false, reason: 'Cannot approve: citation points to unknown evidence ID.' };
  }
  if (req.priority === 'mandatory' && !hasValidEvidence(req, evidenceList, dueAtIso)) {
    return { ok: false, reason: 'Mandatory requirements need at least one valid, non-expired evidence citation.' };
  }
  if (isOverWordLimit(req)) {
    return { ok: false, reason: `Draft exceeds word limit (${countWords(req.draft)} / ${req.wordLimit} words).` };
  }
  return { ok: true };
}

export function canWaiveRequirement(
  req: Requirement,
  evidenceList: Evidence[],
  dueAtIso: string,
  role: Role,
  reason: string,
): { ok: boolean; reason?: string } {
  if (role !== 'reviewer') {
    return { ok: false, reason: 'Only Reviewer/Admin role can waive requirements.' };
  }
  if (!reason.trim() || reason.trim().length < 5) {
    return { ok: false, reason: 'A written reason (at least 5 characters) is required to waive a requirement.' };
  }
  if (hasExpiredEvidence(req, evidenceList, dueAtIso)) {
    return { ok: false, reason: 'R3: Expired evidence can never be waived. Renew the document first.' };
  }
  return { ok: true };
}

export function normalizeText(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function computeTextHash(text: string): string {
  const norm = normalizeText(text);
  let h1 = 0xdeadbeef ^ norm.length;
  let h2 = 0x41c6ce57 ^ norm.length;
  for (let i = 0; i < norm.length; i++) {
    const ch = norm.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 'fnv-' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16);
}

export function makeAuditEvent(
  role: Role | 'system',
  action: string,
  target: string,
  detail: string,
): AuditEvent {
  return {
    id: `AUD-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    at: new Date().toISOString(),
    role,
    action,
    target,
    detail,
  };
}

/**
 * Apply an addendum / corrigendum deterministically (R5):
 * Compares new clauses to existing requirements; flags changed/new clauses and resets approval to pending.
 */
export function applyAddendumToState(
  state: AppState,
  oppId: string,
  addendumText: string,
): { state: AppState; changedCodes: string[]; addedCodes: string[] } {
  const opp = state.opportunities.find((o) => o.id === oppId);
  if (!opp) return { state, changedCodes: [], addedCodes: [] };

  const normAdd = normalizeText(addendumText);
  const existing = state.requirements.filter((r) => r.oppId === oppId);
  const changedCodes: string[] = [];
  const addedCodes: string[] = [];

  const updatedReqs = state.requirements.map((req) => {
    if (req.oppId !== oppId) return req;
    const codeMentioned = normAdd.includes(req.code.toLowerCase());
    const keyMatch =
      (req.code === 'REQ-02' && (normAdd.includes('iot') || normAdd.includes('water') || normAdd.includes('250 words') || normAdd.includes('150 words'))) ||
      (req.code === 'REQ-01' && (normAdd.includes('registration') || normAdd.includes('trade licence') || normAdd.includes('trade license'))) ||
      (req.code === 'REQ-03' && (normAdd.includes('tax') || normAdd.includes('iso'))) ||
      (req.code === 'REQ-04' && (normAdd.includes('cv') || normAdd.includes('key staff') || normAdd.includes('engineer'))) ||
      (req.code === 'REQ-05' && normAdd.includes('data protection')) ||
      (req.code === 'REQ-06' && normAdd.includes('quality assurance'));

    if (codeMentioned || keyMatch) {
      // Detect updated word limit if stated
      const wlMatch = addendumText.match(/(\d{2,4})\s*words/i);
      const nextWordLimit = wlMatch && req.code === 'REQ-02' ? Number(wlMatch[1]) : req.wordLimit;
      changedCodes.push(req.code);
      return {
        ...req,
        changed: true,
        changeNote: `Updated by Corrigendum v${opp.version + 1}: "${addendumText.slice(0, 140)}${addendumText.length > 140 ? '…' : ''}"`,
        status: 'pending' as const,
        wordLimit: nextWordLimit,
        version: req.version + 1,
        updatedAt: new Date().toISOString(),
      };
    }
    return req;
  });

  // If addendum introduces a completely new clause (e.g. non-blacklisting or tender security)
  const newClauseChecks: { test: boolean; text: string; priority: 'mandatory' | 'preferred' }[] = [
    {
      test: normAdd.includes('non-blacklisting') || normAdd.includes('debarment'),
      text: 'Provide a signed non-blacklisting and debarment affidavit per updated addendum.',
      priority: 'mandatory',
    },
    {
      test: normAdd.includes('tender security') || normAdd.includes('bid bond'),
      text: 'Furnish tender security bank guarantee valid 28 days beyond bid validity.',
      priority: 'mandatory',
    },
  ];

  let seq = existing.length + 1;
  const extraReqs: Requirement[] = [];
  for (const nc of newClauseChecks) {
    const alreadyExists = existing.some((r) => normalizeText(r.text).includes(nc.text.slice(0, 20).toLowerCase()));
    if (nc.test && !alreadyExists) {
      const code = `REQ-${String(seq++).padStart(2, '0')}`;
      addedCodes.push(code);
      extraReqs.push({
        id: `${oppId}-${code}-${Date.now()}`,
        oppId,
        code,
        text: nc.text,
        sourceQuote: addendumText.slice(0, 220),
        priority: nc.priority,
        status: 'pending',
        changed: true,
        changeNote: `Added by Corrigendum v${opp.version + 1}`,
        owner: 'Unassigned',
        wordLimit: null,
        draft: '',
        citationIds: [],
        version: 1,
        updatedAt: new Date().toISOString(),
      });
    }
  }

  const nextOpps = state.opportunities.map((o) =>
    o.id === oppId
      ? {
          ...o,
          version: o.version + 1,
          sourceText: `${o.sourceText}\n\n[CORRIGENDUM v${o.version + 1}]\n${addendumText}`,
        }
      : o,
  );

  const event = makeAuditEvent(
    state.role,
    'ADDENDUM_APPLIED',
    oppId,
    `Applied corrigendum v${opp.version + 1}. Changed: ${changedCodes.join(', ') || 'none'}. Added: ${addedCodes.join(', ') || 'none'}. Approvals reset to pending.`,
  );

  return {
    state: {
      ...state,
      opportunities: nextOpps,
      requirements: [...updatedReqs, ...extraReqs],
      auditEvents: [event, ...state.auditEvents],
    },
    changedCodes,
    addedCodes,
  };
}
