import { buildSeedState } from './seed.ts';
import type { AppState } from './types.ts';

export const STORAGE_KEY = 'bidpilot_ai_state_v1';
export const STORAGE_EVAL_KEY = 'bidpilot_ai_eval_v1';
export const STORAGE_VERIFICATION_KEY = 'bidpilot_ai_verification_v1';

export interface LoadStateResult {
  state: AppState;
  recovered: boolean;
  recoveryReason?: string;
}

function isValidState(value: unknown): value is AppState {
  if (!value || typeof value !== 'object') return false;
  const obj = value as Record<string, unknown>;
  return (
    obj.schemaVersion === 1 &&
    Array.isArray(obj.opportunities) &&
    obj.opportunities.length > 0 &&
    Array.isArray(obj.requirements) &&
    Array.isArray(obj.evidence) &&
    Array.isArray(obj.comments) &&
    Array.isArray(obj.auditEvents) &&
    Array.isArray(obj.aiTraces) &&
    typeof obj.memory === 'object' &&
    obj.memory !== null
  );
}

export function loadState(): LoadStateResult {
  if (typeof window === 'undefined') {
    return { state: buildSeedState(), recovered: false };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = buildSeedState();
      saveState(fresh);
      return { state: fresh, recovered: false };
    }
    const parsed: unknown = JSON.parse(raw);
    if (!isValidState(parsed)) {
      const fresh = buildSeedState();
      fresh.auditEvents.unshift({
        id: `AUD-REC-${Date.now()}`,
        at: new Date().toISOString(),
        role: 'system',
        action: 'STORAGE_RECOVERED',
        target: 'localStorage',
        detail: 'Detected invalid schema in localStorage; recovered and reseeded cleanly.',
      });
      saveState(fresh);
      return { state: fresh, recovered: true, recoveryReason: 'Invalid workspace schema detected; reseeded fresh demo data.' };
    }
    return { state: parsed, recovered: false };
  } catch {
    const fresh = buildSeedState();
    fresh.auditEvents.unshift({
      id: `AUD-REC-${Date.now()}`,
      at: new Date().toISOString(),
      role: 'system',
      action: 'STORAGE_RECOVERED',
      target: 'localStorage',
      detail: 'Recovered from corrupt localStorage JSON and reseeded demo data.',
    });
    saveState(fresh);
    return { state: fresh, recovered: true, recoveryReason: 'Corrupt localStorage recovered and reseeded cleanly.' };
  }
}

export function saveState(state: AppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage quota or private mode; ignore silently
  }
}

export function clearAllBrowserData(): AppState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem(STORAGE_EVAL_KEY);
      window.localStorage.removeItem(STORAGE_VERIFICATION_KEY);
    } catch {
      // ignore
    }
  }
  const fresh = buildSeedState();
  fresh.lastResetAt = new Date().toISOString();
  fresh.auditEvents.unshift({
    id: `AUD-WIPE-${Date.now()}`,
    at: new Date().toISOString(),
    role: 'system',
    action: 'DATA_DELETED_AND_RESEEDED',
    target: 'localStorage',
    detail: 'All browser data cleared and replaced with clean synthetic seed data.',
  });
  saveState(fresh);
  return fresh;
}

export function downloadJson(filename: string, data: unknown): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
