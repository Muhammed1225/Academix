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
    'Choose a PDF file.': 'PDF faylı seçin.',
    'Choose a PDF no larger than 10 MB.': '10 MB-dan böyük olmayan PDF seçin.',
    'Unable to upload this PDF. Please try another file.': 'Bu PDF yüklənə bilmədi. Başqa fayl seçin.',
    'Choose a PDF file': 'PDF faylı seçin',
    'Uploading': 'Yüklənir',
    'Student Poll': 'Tələbə sorğusu',
    'Course Link': 'Dərs linki',
    'Create student poll': 'Tələbə sorğusu yarat',
    'Ask a question and let students choose an option.': 'Bir sual verin və tələbələrin seçim etməsinə imkan tanıyın.',
    'Poll question': 'Sorğu sualı',
    'Enter a question': 'Sual daxil edin',
    'Option {p0}': 'Seçim {p0}',
    'Remove option {p0}': 'Seçimi sil: {p0}',
    'Add option': 'Seçim əlavə et',
    'Poll duration': 'Sorğunun müddəti',
    '24 hours': '24 saat',
    '3 days': '3 gün',
    '7 days': '7 gün',
    '30 days': '30 gün',
    'Enter a poll question.': 'Sorğu sualını daxil edin.',
    'Add at least two poll options.': 'Ən azı iki sorğu seçimi əlavə edin.',
    'Add poll': 'Sorğu əlavə et',
    'Add course link': 'Dərs linki əlavə et',
    'URL': 'URL',
    'Optional title': 'İxtiyari başlıq',
    'Course title': 'Dərs adı',
    'Enter a valid http or https URL.': 'Düzgün http və ya https ünvanı daxil edin.',
    'Add link': 'Link əlavə et',
    'Remove poll': 'Sorğunu sil',
    'Remove course link': 'Dərs linkini sil',
    'Your vote has been recorded.': 'Səsiniz qeydə alındı.',
    'Download': 'Yüklə',
    'menu.savedPosts': 'Saxlanılan postlar',
    'savedPosts.title': 'Saxlanılan postlar',
    'savedPosts.description': 'Sonra baxmaq üçün yadda saxladığınız paylaşımlar.',
    'savedPosts.loading': 'Saxlanılan paylaşımlar yüklənir…',
    'savedPosts.loadError': 'Saxlanılan paylaşımları yükləmək mümkün olmadı.',
    'savedPosts.tryAgain': 'Yenidən cəhd et',
    'savedPosts.emptyTitle': 'Hələ saxlanılan paylaşım yoxdur',
    'savedPosts.emptyDescription': 'Burada görmək üçün lentdəki paylaşımları yadda saxlayın.',
    'Upcoming Events': 'Tədbirlər və könüllülüklər',
    'View all': 'Hamısına bax',
    'No upcoming events right now.': 'Hal-hazırda yaxınlaşan tədbir və könüllülük yoxdur.',
    'Most popular upcoming events': 'Ən populyar yaxınlaşan tədbirlər və könüllülüklər',
    'Loading events…': 'Tədbirlər və könüllülüklər yüklənir…',
    'All events': 'Bütün tədbirlər və könüllülüklər',
    'Similar events': 'Oxşar tədbirlər və könüllülüklər',
    'Discover events': 'Tədbir və könüllülükləri kəşf et',
    'Browse events': 'Tədbirlər',
    'Explore upcoming AMAs, hackathons, and community events.': 'Qarşıdakı görüşlər, xakatonlar və icma tədbirləri ilə tanış olun.',
    'Explore upcoming volunteer opportunities.': 'Qarşıdakı könüllülüklər ilə tanış olun.',
    'Filter events': 'Tədbirləri və könüllülükləri süzgəcdən keçir',
    'Showing {p0} of {p1} available events': '{p1} mövcud tədbirdən {p0} göstərilir',
    'No events match these filters': 'Bu süzgəclərə uyğun tədbir və könüllülük tapılmadı',
    'Open {p0} event details': '{p0} tədbiri və könüllülüyü haqqında məlumatı aç',
    'Popular upcoming event': 'Populyar yaxınlaşan tədbir və könüllülük',
    'Previous featured event': 'Əvvəlki seçilmiş tədbir və könüllülük',
    'Next featured event': 'Növbəti seçilmiş tədbir və könüllülük',
    'View event: {p0}': 'Tədbirə və könüllülüyə bax: {p0}',
    '{p0} event photo {p1}': '{p0} tədbiri və könüllülüyü şəkil {p1}',
    'Previous event photo': 'Əvvəlki tədbir və könüllülük şəkli',
    'Next event photo': 'Növbəti tədbir və könüllülük şəkli',
    'Application submitted for {p0}': '{p0} üzrə müraciət göndərildi',
    'Photos for {p0}': '{p0} üçün şəkillər',
    'Submit an application': 'Tədbir və ya könüllülük üçün müraciət',
    'Join this event': 'Bu tədbirə və könüllülüyə qoşul',
    'Tell the event host a little about yourself and why you would like to attend.': 'Tədbirin və könüllülüyün təşkilatçısına özünüz haqqında və niyə iştirak etmək istədiyinizi qısaca bildirin.',
    'Sign in to submit an application for this event.': 'Bu tədbir və könüllülük üçün müraciət göndərmək üçün hesabınıza daxil olun.',
    'Event not found': 'Tədbir və ya könüllülük tapılmadı',
    'This event may no longer be available.': 'Bu tədbir və ya könüllülük artıq mövcud olmaya bilər.',
    'Event details': 'Tədbir və könüllülük təfərrüatları',
    'Networking Events': 'Şəbəkələşmə tədbirləri',
    'Events & Conferences': 'Tədbirlər, könüllülüklər və konfranslar',
    'Find teammates for a competition or team event.': 'Müsabiqə, komanda tədbiri və ya könüllülük üçün komanda yoldaşı tapın.',
    'Choose the competition or team event you want to assemble a team for.': 'Komanda yaratmaq istədiyiniz müsabiqəni, komanda tədbirini və ya könüllülüyü seçin.',
    'Competition or event': 'Müsabiqə, tədbir və ya könüllülük',
    'Select a competition or event': 'Müsabiqə, tədbir və ya könüllülük seçin',
    'Are there upcoming events for applicants?': 'Abituriyentlər üçün qarşıdakı tədbirlər və könüllülüklər varmı?',
    "{p0} passing score:": "{p0} keçid balı:",
    "{p0} estimate:": "{p0} təxmini:",
    "Official DIM passing scores from the \"Abituriyent\" journal (state-funded places, out of 700). The estimate adds a 5-point risk margin for popular programmes (600+).": "DİM-in \"Abituriyent\" jurnalındakı rəsmi keçid balları (dövlət sifarişli yerlər, 700 bal üzərindən). Təxmini bala populyar ixtisaslar (600+) üçün 5 ballıq risk marjası əlavə olunur.",
    "State-funded · {p0}": "Dövlət sifarişi · {p0}",
    "Paid · {p0}": "Ödənişli · {p0}",
    "Popular +{p0}": "Populyar +{p0}",
    "Browse {p0} academic programs with last year's official DIM passing scores.": "{p0} ixtisas və son ilin rəsmi DİM keçid balları.",
    "Chances use only the {p0} official DIM passing scores: P = 1 / (1 + e^(−k·(S − C))), k = {p1}, C = passing score + b (b = 5 for popular programmes).": "Şans yalnız {p0} ilinin rəsmi DİM keçid balları ilə hesablanır: P = 1 / (1 + e^(−k·(S − C))), k = {p1}, C = keçid balı + b (populyar ixtisaslar üçün b = 5).",
    "Total score (S):": "Ümumi bal (S):",
    "Passing score {p0} → C = {p1}": "Keçid balı {p0} → C = {p1}",
    "State-funded places": "Dövlət sifarişli yerlər",
    "Paid places": "Ödənişli yerlər",
    "Full-time": "Əyani",
    "Part-time": "Qiyabi",
    '👋 Hello! I am the Academix AI advisor. Ask me about universities, majors, admission scores, mentors or events — I answer from Academix data.': '👋 Salam! Mən Academix AI məsləhətçiyəm. Universitetlər, ixtisaslar, qəbul balı, mentorlar və ya tədbirlər və könüllülüklər haqqında soruşa bilərsiniz; cavabları Academix məlumatlarından verirəm.',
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
    localTranslation(get().culture, key) || get().resources[key] || fallback || key,
    params,
  ),
}));

/**
 * Translation where the English text itself is the key (like the backend's API messages).
 * Safe outside React components; the app re-mounts its pages when the language changes.
 */
export function tr(text: string, params?: Params) {
  const state = useI18n.getState();
  return format(
    localTranslation(state.culture, resourceKey(text))
      || state.resources[resourceKey(text)]
      || text,
    params,
  );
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
      localTranslation(culture, key) || resources[key] || fallback || key,
      params,
    ),
    [culture, resources],
  );
}
