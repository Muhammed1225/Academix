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

const localTranslations: Record<string, Record<string, string>> = {
  'az-az': {
    'menu.savedPosts': 'Saxlanılan postlar',
    'savedPosts.title': 'Saxlanılan postlar',
    'savedPosts.description': 'Sonra baxmaq üçün yadda saxladığınız paylaşımlar.',
    'savedPosts.loading': 'Saxlanılan paylaşımlar yüklənir…',
    'savedPosts.loadError': 'Saxlanılan paylaşımları yükləmək mümkün olmadı.',
    'savedPosts.tryAgain': 'Yenidən cəhd et',
    'savedPosts.emptyTitle': 'Hələ saxlanılan paylaşım yoxdur',
    'savedPosts.emptyDescription': 'Burada görmək üçün lentdəki paylaşımları yadda saxlayın.',
  },
};

function localTranslation(culture: string, key: string) {
  const normalizedCulture = culture.toLowerCase();
  return localTranslations[normalizedCulture]?.[key]
    ?? localTranslations[normalizedCulture.split('-')[0]]?.[key];
}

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

  t: (key, fallback, params) => format(
    get().resources[key] || localTranslation(get().culture, key) || fallback || key,
    params,
  ),
}));

/**
 * Translation where the English text itself is the key (like the backend's API messages).
 * Safe outside React components; the app re-mounts its pages when the language changes.
 */
export function tr(text: string, params?: Params) {
  return format(useI18n.getState().resources[resourceKey(text)] || text, params);
}

/**
 * Translates "Finance • Baku Higher Oil School (BHOS) • Class of 2030"-style profile lines part by part,
 * so majors, universities and roles reuse their own translations.
 */
export function trParts(text: string | undefined) {
  if (!text) return text ?? '';
  if (useI18n.getState().resources[resourceKey(text)]) return tr(text);
  return text.split(' • ').map((part) => {
    const classOf = /^Class of ('?\d{2,4})$/.exec(part.trim());
    return classOf ? tr('Class of {p0}', { p0: classOf[1] }) : tr(part.trim());
  }).join(' • ');
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/**
 * "November 30, 2026" / "30 noyabr 2026". Month names come from the translations because some
 * browsers (and embedded webviews) have no Azerbaijani calendar data and print "2026 M11 30".
 */
export function formatDate(value: string | number | Date | null | undefined) {
  if (value == null || value === '') return '';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const { culture, t } = useI18n.getState();
  const month = t(`date.month${date.getMonth() + 1}`, MONTHS[date.getMonth()]);
  return culture.toLowerCase().startsWith('en')
    ? `${month} ${date.getDate()}, ${date.getFullYear()}`
    : `${date.getDate()} ${month} ${date.getFullYear()}`;
}

/** Longest text that is its own key; the backend stores keys in a 256-character column. */
const MAX_TEXT_KEY = 256;

/** The text itself, or for longer texts "text:" + its FNV-1a hash (hex, over UTF-16 code units). */
export function resourceKey(text: string) {
  if (text.length <= MAX_TEXT_KEY) return text;
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return `text:${hash.toString(16).padStart(8, '0')}`;
}

/** React hook: re-renders when the language changes. */
export function useT() {
  const resources = useI18n((state) => state.resources);
  const culture = useI18n((state) => state.culture);
  return useCallback(
    (key: string, fallback?: string, params?: Params) => format(
      resources[key] || localTranslation(culture, key) || fallback || key,
      params,
    ),
    [culture, resources],
  );
}
