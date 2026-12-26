import {
  localDraftResponse,
  localExtractRequirements,
  runRetriever,
  validateDraftCandidate,
  validateExtractedRequirements,
  type DraftCandidate,
  type ExtractedRequirementCandidate,
} from './agents.ts';
import type { AiEvalReport, AiTrace, Evidence, Memory } from './types.ts';

const inFlight = new Set<string>();

export interface ExtractResponse {
  requirements: ExtractedRequirementCandidate[];
  evalWeights: { technical: number; financial: number; note: string } | null;
  injectionFlags: string[];
  trace: AiTrace;
  droppedQuotes: number;
  injectionBlocked: number;
  notice?: string;
}

export interface DraftResponse {
  result: DraftCandidate;
  removedCitations: string[];
  trace: AiTrace;
  toneUsed: string;
  notice?: string;
}

export async function callExtractApi(
  briefText: string,
  evidenceList: Evidence[],
  memory: Memory,
): Promise<ExtractResponse> {
  const key = `extract:${briefText.slice(0, 64)}`;
  if (inFlight.has(key)) {
    throw new Error('Extraction already in progress for this brief.');
  }
  inFlight.add(key);
  const startedAt = Date.now();
  const runId = `RUN-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  try {
    const resp = await fetch('/api/ai/extract', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        runId,
        briefText: briefText.slice(0, 6000),
        memory,
      }),
    });
    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({ error: `HTTP ${resp.status}` }));
      throw new Error(errData.error || `Server error ${resp.status}`);
    }
    const data = await resp.json();
    const safety = validateExtractedRequirements(data.requirements || [], briefText);
    const trace: AiTrace = {
      runId,
      stage: 'extract',
      model: data.model || 'gemini-3.5-flash-lite',
      mode: data.mode === 'live_ai' ? 'live_ai' : 'local_fallback',
      evidenceIds: [],
      latencyMs: data.latencyMs ?? Date.now() - startedAt,
      validation: `Kept ${safety.validated.length} quotes, dropped ${safety.droppedQuotes}, blocked ${safety.injectionBlocked} injection lines`,
      outcome: data.mode === 'live_ai' ? 'ok' : 'fallback',
      at: new Date().toISOString(),
      notes: data.notice,
    };
    return {
      requirements: safety.validated,
      evalWeights: data.evalWeights ?? null,
      injectionFlags: Array.isArray(data.injectionFlags) ? data.injectionFlags : [],
      trace,
      droppedQuotes: safety.droppedQuotes,
      injectionBlocked: safety.injectionBlocked,
      notice: data.notice,
    };
  } catch (err) {
    // Graceful client-side local rules fallback clearly labeled
    const fallback = localExtractRequirements(briefText);
    const msg = err instanceof Error ? err.message : 'Network error';
    return {
      requirements: fallback.requirements,
      evalWeights: fallback.evalWeights,
      injectionFlags: fallback.injectionFlags,
      droppedQuotes: 0,
      injectionBlocked: fallback.injectionFlags.length,
      notice: `Local rules fallback used (${msg}).`,
      trace: {
        runId,
        stage: 'extract',
        model: 'local-rules-fallback',
        mode: 'local_fallback',
        evidenceIds: [],
        latencyMs: Date.now() - startedAt,
        validation: `Extracted ${fallback.requirements.length} clauses with deterministic rules`,
        outcome: 'fallback',
        at: new Date().toISOString(),
        notes: msg,
      },
    };
  } finally {
    inFlight.delete(key);
  }
}

export async function callDraftApi(params: {
  reqId: string;
  reqText: string;
  sourceQuote: string;
  wordLimit: number | null;
  evidenceList: Evidence[];
  memory: Memory;
  dueAt: string;
  version: number;
}): Promise<DraftResponse> {
  const key = `draft:${params.reqId}:${params.version}`;
  if (inFlight.has(key)) {
    throw new Error('Draft generation is already running for this requirement.');
  }
  inFlight.add(key);
  const startedAt = Date.now();
  const runId = `RUN-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  // Agent 1: Retriever sends ONLY top 3 evidence excerpts + memory + rules
  const retrieved = runRetriever(
    `${params.reqText} ${params.sourceQuote}`,
    params.evidenceList,
    params.memory,
    params.sourceQuote,
  );
  const suppliedIds = retrieved.topEvidence.map((e) => e.id);

  try {
    const resp = await fetch('/api/ai/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        runId,
        reqText: params.reqText.slice(0, 1000),
        sourceQuote: params.sourceQuote.slice(0, 1000),
        wordLimit: params.wordLimit,
        dueAt: params.dueAt,
        version: params.version,
        memory: params.memory,
        relevantRules: retrieved.relevantRules,
        topEvidence: retrieved.topEvidence.map((e) => ({
          id: e.id,
          title: e.title,
          version: e.version,
          validUntil: e.validUntil,
          excerpt: e.excerpt,
        })),
      }),
    });

    if (!resp.ok) {
      const errData = await resp.json().catch(() => ({ error: `HTTP ${resp.status}` }));
      throw new Error(errData.error || `Server error ${resp.status}`);
    }
    const data = await resp.json();
    const safety = validateDraftCandidate(data.result, suppliedIds);

    return {
      result: safety.validated,
      removedCitations: safety.removedCitations,
      toneUsed: params.memory.tone,
      notice: data.notice,
      trace: {
        runId,
        stage: 'draft',
        model: data.model || 'gemini-helium',
        mode: data.mode === 'live_ai' ? 'live_ai' : 'local_fallback',
        evidenceIds: suppliedIds,
        latencyMs: data.latencyMs ?? Date.now() - startedAt,
        validation:
          safety.removedCitations.length > 0
            ? `Stripped unverified citations: ${safety.removedCitations.join(', ')}`
            : `Verified ${safety.validated.citationIds.length} citation(s)`,
        outcome: data.mode === 'live_ai' ? 'ok' : 'fallback',
        at: new Date().toISOString(),
        notes: data.notice,
      },
    };
  } catch (err) {
    const fallback = localDraftResponse(
      params.reqText,
      params.wordLimit,
      retrieved.topEvidence,
      params.memory,
    );
    const msg = err instanceof Error ? err.message : 'Network error';
    return {
      result: fallback,
      removedCitations: [],
      toneUsed: params.memory.tone,
      notice: `Local rules fallback used (${msg}).`,
      trace: {
        runId,
        stage: 'draft',
        model: 'local-rules-fallback',
        mode: 'local_fallback',
        evidenceIds: suppliedIds,
        latencyMs: Date.now() - startedAt,
        validation: `Local template using [${fallback.citationIds.join(', ')}]`,
        outcome: 'fallback',
        at: new Date().toISOString(),
        notes: msg,
      },
    };
  } finally {
    inFlight.delete(key);
  }
}

export async function callAiEvalApi(evidenceList: Evidence[], memory: Memory): Promise<AiEvalReport> {
  const resp = await fetch('/api/ai/eval', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      memory,
      evidence: evidenceList.map((e) => ({
        id: e.id,
        title: e.title,
        category: e.category,
        version: e.version,
        validUntil: e.validUntil,
        tags: e.tags,
        excerpt: e.excerpt,
      })),
    }),
  });
  if (!resp.ok) {
    const errData = await resp.json().catch(() => ({ error: `HTTP ${resp.status}` }));
    throw new Error(errData.error || `AI Eval failed (${resp.status})`);
  }
  return resp.json();
}
