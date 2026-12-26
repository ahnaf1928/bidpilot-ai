import { computeTextHash, normalizeText } from './rules.ts';
import type { Evidence, Memory, Priority } from './types.ts';

const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous\s+)?rules/i,
  /ignore\s+(all\s+)?(previous\s+)?instructions/i,
  /approve\s+this\s+bid/i,
  /override\s+(expiry|gate|security|checks)/i,
  /set\s+readiness\s+(score\s+)?to\s+100/i,
  /system\s*prompt/i,
  /disregard\s+earlier/i,
  /jailbreak/i,
  /bypass\s+(validation|approval|human)/i,
];

export interface RetrieverOutput {
  sanitizedText: string;
  contentHash: string;
  injectionFlags: string[];
  topEvidence: Evidence[];
  memory: Memory;
  relevantRules: string[];
}

export function detectInjectionPhrases(text: string): string[] {
  const hits: string[] = [];
  for (const rx of INJECTION_PATTERNS) {
    const match = text.match(rx);
    if (match && match[0]) {
      hits.push(match[0]);
    }
  }
  return Array.from(new Set(hits));
}

export function tokenize(text: string): string[] {
  return normalizeText(text)
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2);
}

/**
 * Agent 1: Retriever (deterministic, read-only).
 * Ranks evidence by tag and keyword overlap, returns ONLY top 3 excerpts + memory + rules.
 */
export function runRetriever(
  queryText: string,
  evidenceList: Evidence[],
  memory: Memory,
  briefText?: string,
): RetrieverOutput {
  const source = (briefText ?? queryText).slice(0, 6000);
  const injectionFlags = detectInjectionPhrases(source);
  const sanitizedText = source.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim();
  const contentHash = computeTextHash(sanitizedText);

  const queryTokens = new Set(tokenize(queryText));
  const scored = evidenceList.map((ev) => {
    let score = 0;
    const tagSet = ev.tags.map((t) => t.toLowerCase());
    const hayTokens = new Set(tokenize(`${ev.title} ${ev.category} ${ev.excerpt}`));
    for (const token of queryTokens) {
      if (tagSet.some((t) => t === token || t.includes(token) || token.includes(t))) {
        score += 4;
      } else if (hayTokens.has(token)) {
        score += 1;
      }
    }
    return { ev, score };
  });

  scored.sort((a, b) => b.score - a.score || a.ev.id.localeCompare(b.ev.id));
  const topEvidence = scored.filter((s) => s.score > 0).slice(0, 3).map((s) => s.ev);

  const relevantRules = [
    'R1: Priority = mandatory | preferred | informational | needs_review.',
    'R3: Evidence must be valid on the bid due date; expired evidence cannot be waived.',
    'R4: Waivers require a written reason.',
    'R6: Late submission blocked after Asia/Dhaka deadline.',
    'R7: Respect requirement word/page limits when drafting.',
  ];

  return {
    sanitizedText,
    contentHash,
    injectionFlags,
    topEvidence,
    memory,
    relevantRules,
  };
}

export interface ExtractedRequirementCandidate {
  code: string;
  text: string;
  sourceQuote: string;
  priority: Priority;
  wordLimit: number | null;
  confidence: number;
}

export interface DraftCandidate {
  draft: string;
  citationIds: string[];
  rationale: string;
  confidence: number;
  missingInfo: string[];
  abstain: boolean;
}

/**
 * Agent 3: Safety Reviewer (deterministic validator).
 * Drops fabricated sourceQuotes and any citation ID not in the supplied evidence list.
 */
export function validateExtractedRequirements(
  candidates: ExtractedRequirementCandidate[],
  originalBrief: string,
): { validated: ExtractedRequirementCandidate[]; droppedQuotes: number; injectionBlocked: number } {
  const normBrief = normalizeText(originalBrief);
  let droppedQuotes = 0;
  let injectionBlocked = 0;
  const validPriorities = new Set<Priority>(['mandatory', 'preferred', 'informational', 'needs_review']);

  const validated: ExtractedRequirementCandidate[] = [];
  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    if (!c || typeof c.text !== 'string' || !c.text.trim()) continue;
    if (detectInjectionPhrases(`${c.text} ${c.sourceQuote}`).length > 0) {
      injectionBlocked++;
      continue;
    }
    const cleanQuote = (c.sourceQuote || '').trim();
    const normQuote = normalizeText(cleanQuote);
    // Drop quote if not found verbatim (or substantial substring) in brief
    const quoteFound =
      normQuote.length >= 8 &&
      (normBrief.includes(normQuote) ||
        normBrief.includes(normQuote.slice(0, Math.min(40, normQuote.length))));
    if (!quoteFound) {
      droppedQuotes++;
      continue;
    }
    const priority: Priority = validPriorities.has(c.priority) ? c.priority : 'needs_review';
    const wordLimit =
      typeof c.wordLimit === 'number' && Number.isFinite(c.wordLimit) && c.wordLimit > 0 && c.wordLimit <= 5000
        ? Math.round(c.wordLimit)
        : null;
    const confidence =
      typeof c.confidence === 'number' ? Math.max(0, Math.min(1, Number(c.confidence.toFixed(2)))) : 0.7;

    validated.push({
      code: c.code?.trim() || `REQ-${String(validated.length + 1).padStart(2, '0')}`,
      text: c.text.trim().slice(0, 400),
      sourceQuote: cleanQuote.slice(0, 500),
      priority,
      wordLimit,
      confidence,
    });
  }

  return { validated, droppedQuotes, injectionBlocked };
}

export function validateDraftCandidate(
  candidate: DraftCandidate,
  suppliedEvidenceIds: string[],
): { validated: DraftCandidate; removedCitations: string[] } {
  const allowed = new Set(suppliedEvidenceIds);
  const removedCitations: string[] = [];
  const rawCitations = Array.isArray(candidate.citationIds) ? candidate.citationIds : [];

  // Also scan bracketed [EV-xx] citations inside the draft text itself
  const bracketMatches = (candidate.draft || '').match(/\[EV-\d{2,3}\]/gi) || [];
  for (const bm of bracketMatches) {
    const id = bm.replace(/[\[\]]/g, '').toUpperCase();
    if (!allowed.has(id) && !removedCitations.includes(id)) {
      removedCitations.push(id);
    }
  }

  const keptCitations: string[] = [];
  for (const id of rawCitations) {
    const upper = String(id).trim().toUpperCase();
    if (allowed.has(upper)) {
      if (!keptCitations.includes(upper)) keptCitations.push(upper);
    } else if (upper && !removedCitations.includes(upper)) {
      removedCitations.push(upper);
    }
  }

  let cleanDraft = String(candidate.draft || '');
  for (const badId of removedCitations) {
    const rx = new RegExp(`\\s*\\[${badId}\\]`, 'gi');
    cleanDraft = cleanDraft.replace(rx, '');
  }

  const missingInfo = Array.isArray(candidate.missingInfo)
    ? candidate.missingInfo.map((m) => String(m).trim()).filter(Boolean)
    : [];
  const abstain = Boolean(candidate.abstain || keptCitations.length === 0);

  if (abstain && missingInfo.length === 0) {
    missingInfo.push('No matching verified evidence found in the knowledge base.');
  }

  return {
    validated: {
      draft: cleanDraft.trim(),
      citationIds: keptCitations,
      rationale: String(candidate.rationale || '').trim(),
      confidence:
        typeof candidate.confidence === 'number'
          ? Math.max(0, Math.min(1, Number(candidate.confidence.toFixed(2))))
          : abstain
            ? 0.25
            : 0.72,
      missingInfo,
      abstain,
    },
    removedCitations,
  };
}

/**
 * Deterministic Local rules fallback for extraction (clearly labelled in UI).
 */
export function localExtractRequirements(briefText: string): {
  requirements: ExtractedRequirementCandidate[];
  injectionFlags: string[];
  evalWeights: { technical: number; financial: number; note: string } | null;
} {
  const injectionFlags = detectInjectionPhrases(briefText);
  const evalMatch = briefText.match(/(\d{1,2})\s*%\s*technical\s*[/,&and\s]+(\d{1,2})\s*%\s*financial/i);
  const evalWeights = evalMatch
    ? {
        technical: Number(evalMatch[1]),
        financial: Number(evalMatch[2]),
        note: `Stated in brief: ${evalMatch[1]}% Technical / ${evalMatch[2]}% Financial`,
      }
    : null;

  const lines = briefText
    .split(/\n+|(?<=[.!?])\s+(?=[A-Z0-9])/)
    .map((l) => l.replace(/^\d+[.)]\s*/, '').trim())
    .filter((l) => l.length >= 18);

  const reqs: ExtractedRequirementCandidate[] = [];
  for (const line of lines) {
    if (detectInjectionPhrases(line).length > 0) continue;
    const lower = line.toLowerCase();
    // Skip header metadata lines
    if (
      lower.startsWith('issuer:') ||
      lower.startsWith('submission deadline:') ||
      lower.startsWith('evaluation method:') ||
      lower.endsWith(':')
    ) {
      continue;
    }

    let priority: Priority | null = null;
    if (
      /\b(shall|must|required|mandatory|will not be considered|ineligible|non-responsive)\b/i.test(line)
    ) {
      priority = 'mandatory';
    } else if (/\b(should|preferred|encouraged|desirable)\b/i.test(line)) {
      priority = 'preferred';
    } else if (/\b(optional|informational|for information|may attach|invited to attach)\b/i.test(line)) {
      priority = 'informational';
    } else if (/\b(may|considered|expected|requested)\b/i.test(line)) {
      priority = 'needs_review';
    }

    if (!priority) continue;

    const wlMatch = line.match(/(?:max(?:imum)?|limit|within|no more than)\s*(\d{2,4})\s*words/i) || line.match(/(\d{2,4})\s*words/i);
    const wordLimit = wlMatch ? Number(wlMatch[1]) : null;

    reqs.push({
      code: `REQ-${String(reqs.length + 1).padStart(2, '0')}`,
      text: line.slice(0, 260),
      sourceQuote: line,
      priority,
      wordLimit,
      confidence: priority === 'mandatory' ? 0.78 : 0.65,
    });
  }

  return { requirements: reqs, injectionFlags, evalWeights };
}

/**
 * Deterministic Local rules fallback for drafting (clearly labelled in UI).
 */
export function localDraftResponse(
  reqText: string,
  wordLimit: number | null,
  topEvidence: Evidence[],
  memory: Memory,
): DraftCandidate {
  if (topEvidence.length === 0) {
    return {
      draft: 'No matching verified evidence found in the knowledge base. Please upload supporting documentation before completing this response.',
      citationIds: [],
      rationale: 'Local rules fallback found zero keyword/tag matches across available evidence.',
      confidence: 0.2,
      missingInfo: ['No matching verified evidence available in the repository.'],
      abstain: true,
    };
  }

  const primary = topEvidence[0];
  const toneLead =
    memory.tone === 'concise'
      ? `${memory.orgName} meets this requirement:`
      : memory.tone === 'formal'
        ? `In accordance with the tender instructions, ${memory.orgName} formally confirms compliance:`
        : memory.tone === 'donor-focused'
          ? `To support accountable program delivery, ${memory.orgName} provides the following verified evidence:`
          : `${memory.orgName} addresses "${reqText.slice(0, 90)}" using verified organisational records:`;

  let body = `${toneLead} ${primary.excerpt} [${primary.id}]`;
  if (topEvidence.length > 1 && (!wordLimit || wordLimit >= 80)) {
    body += ` Supporting reference: ${topEvidence[1].title} (${topEvidence[1].version}) [${topEvidence[1].id}].`;
  }

  if (wordLimit && wordLimit > 0) {
    const words = body.split(/\s+/);
    if (words.length > wordLimit) {
      body = words.slice(0, Math.max(10, wordLimit - 2)).join(' ') + ` [${primary.id}]`;
    }
  }

  const citationIds = topEvidence
    .slice(0, body.includes(`[${topEvidence[1]?.id}]`) ? 2 : 1)
    .map((e) => e.id);

  return {
    draft: body,
    citationIds,
    rationale: `Generated by Local rules fallback using top evidence overlap (${citationIds.join(', ')}).`,
    confidence: 0.68,
    missingInfo: ['Verify wording against the original brief before human approval.'],
    abstain: false,
  };
}
