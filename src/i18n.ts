import { useCallback } from 'react';
import { create } from 'zustand';

/**
 * UI translations come from the backend's LocalizationResource table (GET /api/localization/{culture}),
 * the same design as ibrahimlive. A missing key falls back to the English text passed to t(), then to the key.
 */
export interface Culture {
  code: string;
  name: string;
  nativeName: string;
  isDefault: boolean;
}

type Params = Record<string, string | number>;

interface I18nState {
  culture: string;
  cultures: Culture[];
  resources: Record<string, string>;
  loaded: boolean;
  init: () => Promise<void>;
  setCulture: (culture: string) => Promise<void>;
  t: (key: string, fallback?: string, params?: Params) => string;
}

const storageKey = 'academix.culture';
export const defaultCulture = 'az-az';

function storedCulture() {
  try {
    return window.localStorage.getItem(storageKey) ?? defaultCulture;
  } catch {
    return defaultCulture;
  }
}

function format(text: string, params?: Params) {
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

async function fetchJson<T>(path: string): Promise<T> {
  const response = await fetch(path, { credentials: 'include', headers: { Accept: 'application/json' } });
  if (!response.ok) throw new Error(`Unable to load ${path}`);
  return response.json() as Promise<T>;
}

export const useI18n = create<I18nState>((set, get) => ({
  culture: typeof window === 'undefined' ? defaultCulture : storedCulture(),
  cultures: [],
  resources: {},
  loaded: false,

  init: async () => {
    const [cultures] = await Promise.all([
      fetchJson<Culture[]>('/api/localization/cultures').catch(() => [] as Culture[]),
      get().setCulture(get().culture),
    ]);
    set({ cultures });
  },

  setCulture: async (culture) => {
    try {
      const result = await fetchJson<{ culture: string; resources: Record<string, string> }>(`/api/localization/${encodeURIComponent(culture)}`);
      set({ culture: result.culture, resources: result.resources, loaded: true });
      try {
        window.localStorage.setItem(storageKey, result.culture);
      } catch {
        // Private mode: the choice only lasts for this visit.
      }
      document.documentElement.lang = result.culture.split('-')[0];
    } catch {
      set({ loaded: true });
    }
  },

  t: (key, fallback, params) => format(get().resources[key] || fallback || key, params),
}));

/**
 * Translation where the English text itself is the key (like the backend's API messages).
 * Safe outside React components; the app re-mounts its pages when the language changes.
 */
export function tr(text: string, params?: Params) {
  return format(useI18n.getState().resources[text] || text, params);
}

/** React hook: re-renders when the language changes. */
export function useT() {
  const resources = useI18n((state) => state.resources);
  return useCallback(
    (key: string, fallback?: string, params?: Params) => format(resources[key] || fallback || key, params),
    [resources],
  );
}
