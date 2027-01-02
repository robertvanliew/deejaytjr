import saved from '../data/editable/home.json';

/**
 * The movable sections of the homepage, arranged in /admin/home. The opening
 * photograph with the headline always comes first and the booking form always
 * comes last, so neither the page's main heading nor its purpose can be lost.
 */
export const HOME_SECTIONS = [
  { key: 'three-peat', label: 'The record and the three winning routines' },
  { key: 'results', label: 'Your results in one line' },
  { key: 'clients', label: 'Client names' },
  { key: 'rooms', label: 'Four ways to book you' },
  { key: 'strip', label: 'Moving photo strip' },
  { key: 'story', label: 'Your story' },
  { key: 'steps', label: 'How booking works' },
  { key: 'watch', label: 'Videos' },
  { key: 'international', label: 'Bookable worldwide' },
  { key: 'press', label: 'Press' },
  { key: 'faq', label: 'Questions planners ask' },
] as const;
export type HomeKey = (typeof HOME_SECTIONS)[number]['key'];
export interface Home { order: HomeKey[]; hidden: HomeKey[] }

const KEYS = HOME_SECTIONS.map((s) => s.key) as HomeKey[];
export const DEFAULT_HOME: Home = { order: KEYS, hidden: [] };

/** Unknown names are dropped and missing ones go at the end, so nothing disappears by accident. */
export function cleanHome(raw: unknown): Home {
  const r = (raw ?? {}) as Partial<Record<keyof Home, unknown>>;
  const list = (v: unknown) => [...new Set(Array.isArray(v) ? v : [])].filter((k): k is HomeKey => KEYS.includes(k as HomeKey));
  const order = list(r.order);
  return { order: [...order, ...KEYS.filter((k) => !order.includes(k))], hidden: list(r.hidden) };
}

const home = cleanHome(saved);
export const HOME_ORDER = home.order.filter((k) => !home.hidden.includes(k));
