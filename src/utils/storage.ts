import type { StoredAppState } from '../types/study';

const STORAGE_KEY = 'axiom_textbook_ch5_ch9_v1';

export const DEFAULT_STORED_STATE: StoredAppState = {
  progress: {},
  history: [],
  customCards: [],
  bestOverallStreak: 0,
};

export function loadAppState(): StoredAppState {
  if (typeof window === 'undefined') return DEFAULT_STORED_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STORED_STATE;
    const parsed = JSON.parse(raw) as Partial<StoredAppState>;
    return {
      progress: parsed && typeof parsed.progress === 'object' && parsed.progress ? parsed.progress : {},
      history: Array.isArray(parsed?.history) ? parsed.history.slice(0, 30) : [],
      customCards: Array.isArray(parsed?.customCards) ? parsed.customCards : [],
      bestOverallStreak:
        typeof parsed?.bestOverallStreak === 'number' && Number.isFinite(parsed.bestOverallStreak)
          ? parsed.bestOverallStreak
          : 0,
    };
  } catch {
    return DEFAULT_STORED_STATE;
  }
}

export function saveAppState(state: StoredAppState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function clearAppState(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage access errors
  }
}
