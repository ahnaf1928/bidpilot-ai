export type Channel = 'donor' | 'egp' | 'enterprise';

export type WorkflowStage =
  | 'Intake'
  | 'Bid/No-bid'
  | 'Compliance matrix'
  | 'Assign owners'
  | 'Draft'
  | 'Review'
  | 'Submission gate'
  | 'Submitted'
  | 'Outcome';

export type OutcomeStatus = 'none' | 'won' | 'lost' | 'no_response';

export type Priority = 'mandatory' | 'preferred' | 'informational' | 'needs_review';

export type RequirementStatus = 'pending' | 'drafted' | 'approved' | 'waived';

export type Role = 'writer' | 'reviewer';

export type ToneOption = 'professional' | 'concise' | 'formal' | 'donor-focused';

export interface EvalWeights {
  technical: number;
  financial: number;
  note: string;
}

export interface Opportunity {
  id: string;
  title: string;
  issuer: string;
  channel: Channel;
  dueAt: string; // ISO string
  stage: WorkflowStage;
  outcome: OutcomeStatus;
  contentHash: string;
  version: number;
  evalWeights: EvalWeights | null;
  sourceText: string;
  tenderSecurity?: string;
}

export interface Requirement {
  id: string;
  oppId: string;
  code: string;
  text: string;
  sourceQuote: string;
  priority: Priority;
  status: RequirementStatus;
  changed: boolean;
  changeNote?: string;
  owner: string;
  wordLimit: number | null;
  draft: string;
  citationIds: string[];
  waiverReason?: string;
  rejectionReason?: string;
  confidence?: number;
  missingInfo?: string[];
  rationale?: string;
  abstain?: boolean;
  toneUsed?: string;
  draftMode?: 'live_ai' | 'local_fallback' | 'manual';
  version: number;
  updatedAt: string;
}

export interface Evidence {
  id: string;
  title: string;
  category: string;
  version: string;
  validUntil: string; // YYYY-MM-DD
  tags: string[];
  excerpt: string;
  issuerRef?: string;
}

export interface Comment {
  id: string;
  reqId: string;
  author: string;
  text: string;
  at: string;
}

export interface Memory {
  orgName: string;
  tone: ToneOption;
  launchRegion: string;
}

export interface AiTrace {
  runId: string;
  stage: 'extract' | 'draft' | 'eval' | 'addendum';
  model: string;
  mode: 'live_ai' | 'local_fallback' | 'blocked';
  evidenceIds: string[];
  latencyMs: number;
  validation: string;
  outcome: 'ok' | 'fallback' | 'rejected' | 'error';
  at: string;
  notes?: string;
}

export interface AuditEvent {
  id: string;
  at: string;
  role: Role | 'system';
  action: string;
  target: string;
  detail: string;
}

export interface AppState {
  schemaVersion: number;
  role: Role;
  selectedOppId: string;
  opportunities: Opportunity[];
  requirements: Requirement[];
  evidence: Evidence[];
  comments: Comment[];
  memory: Memory;
  aiTraces: AiTrace[];
  auditEvents: AuditEvent[];
  lastResetAt: string | null;
  createdAt: string;
}

export interface ReadinessBreakdown {
  score: number; // 0-100, 1 decimal
  mandatoryTotal: number;
  mandatoryCovered: number;
  mandatoryRatio: number;
  activeTotal: number;
  citationCovered: number;
  citationRatio: number;
  draftedCount: number;
  draftedRatio: number;
  approvedCount: number;
  approvedRatio: number;
}

export interface SubmissionGateResult {
  canSubmit: boolean;
  isLate: boolean;
  urgency: 'OVERDUE' | 'URGENT' | 'NORMAL';
  hoursRemaining: number;
  blockingReqCodes: string[];
  reasons: { code: string; reason: string }[];
}

export interface AuditTestResult {
  id: string;
  name: string;
  expected: string;
  actual: string;
  status: 'PASS' | 'FAIL';
}

export interface AiEvalClauseResult {
  id: string;
  clause: string;
  expectedPriority: Priority;
  actualPriority: Priority;
  expectedEvidence: string[];
  actualCitations: string[];
  inventedCitations: string[];
  priorityMatch: boolean;
  biasCheckPriority?: Priority;
  biasMatch?: boolean;
  mode: 'live_ai' | 'local_fallback';
}

export interface AiEvalReport {
  ranAt: string;
  model: string;
  mode: 'live_ai' | 'local_fallback';
  passed: boolean;
  priorityScore: number;
  total: number;
  inventedCitationCount: number;
  biasPassed: boolean;
  items: AiEvalClauseResult[];
}
