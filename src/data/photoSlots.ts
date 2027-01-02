import saved from './editable/photos.json';
import { PHOTOS, type PhotoKey } from './photos';
import markets from './markets.json';

/**
 * Which photograph goes where, chosen in /admin/photos.
 *
 * A slot is a place on the site that takes one photo. Each has a default, so
 * the settings file only holds what was changed, and a photo that is removed
 * or hidden gives way to the default instead of leaving a gap.
 */
export interface Slot { key: string; label: string; group: string; path: string; photo: PhotoKey }

const named = (m: { photo?: string }) => m.photo && m.photo in PHOTOS;
const city = (id: string) => id.split('-').map((w) => w[0]!.toUpperCase() + w.slice(1)).join(' ');

export const SLOTS: Slot[] = [
  { key: 'home', label: 'Top of the homepage', group: 'Homepage', path: '/', photo: 'hero-decks' },
  { key: 'room-clubs', label: 'Clubs and festivals', group: 'Homepage', path: '/#book', photo: 'stage-wide' },
  { key: 'room-private', label: 'Private events', group: 'Homepage', path: '/#book', photo: 'performance-wide' },
  { key: 'room-corporate', label: 'Corporate events', group: 'Homepage', path: '/#book', photo: 'dmc-canada-2026-mic' },
  { key: 'room-brands', label: 'Brand partnerships', group: 'Homepage', path: '/#book', photo: 'raptors905-purple' },
  { key: 'story', label: 'Your story', group: 'Homepage', path: '/#story', photo: 'portrait-decks' },
  { key: 'clubs', label: 'Clubs and festivals', group: 'Booking pages', path: '/clubs-and-festivals', photo: 'stage-crowd' },
  { key: 'private', label: 'Private events', group: 'Booking pages', path: '/private-events', photo: 'performance-wide' },
  { key: 'corporate', label: 'Corporate events', group: 'Booking pages', path: '/corporate-events', photo: 'stage-crowd' },
  { key: 'holiday', label: 'Holiday parties', group: 'Booking pages', path: '/corporate-events/holiday-parties', photo: 'performance-wide' },
  { key: 'brands', label: 'Brand partnerships', group: 'Booking pages', path: '/brand-partnerships', photo: 'dmc-2024-hands' },
  { key: 'destination', label: 'Destination events', group: 'Booking pages', path: '/destination-events', photo: 'portrait-turntable' },
  { key: 'toronto', label: 'Female DJ Toronto', group: 'Canada', path: '/female-dj-toronto', photo: 'hero-decks' },
  { key: 'canada', label: 'Canada', group: 'Canada', path: '/canada', photo: 'dmc-2024-booth' },
  { key: 'mississauga', label: 'Mississauga', group: 'Canada', path: '/canada/mississauga', photo: 'raptors905-booth' },
  { key: 'muskoka', label: 'Muskoka', group: 'Canada', path: '/canada/muskoka', photo: 'portrait-turntable' },
  { key: 'niagara', label: 'Niagara', group: 'Canada', path: '/canada/niagara', photo: 'portrait-decks' },
  { key: 'oakville', label: 'Oakville', group: 'Canada', path: '/canada/oakville', photo: 'performance-wide' },
  { key: 'ottawa', label: 'Ottawa', group: 'Canada', path: '/canada/ottawa', photo: 'club-set' },
  { key: 'york-region', label: 'York Region', group: 'Canada', path: '/canada/york-region', photo: 'stage-crowd' },
  { key: 'royal-york', label: 'Fairmont Royal York', group: 'Canada', path: '/canada/venues/fairmont-royal-york', photo: 'stage-crowd' },
  { key: 'international', label: 'International', group: 'International', path: '/international', photo: 'stage-wide' },
  { key: 'usa', label: 'United States', group: 'International', path: '/international/usa', photo: 'club-set' },
  ...(markets.markets as unknown as { key: string; photo?: string; pages?: Record<string, { path: string }> }[])
    .filter((m) => named(m) && Object.keys(m.pages ?? {}).length)
    .map((m) => ({
      key: `market-${m.key}`,
      label: city(m.key),
      group: 'International',
      path: (m.pages!.en ?? Object.values(m.pages!)[0])!.path,
      photo: m.photo as PhotoKey,
    })),
];

export type Focus = [x: number, y: number];
export interface PhotoChoices {
  slots: Record<string, string>;
  strip: string[];
  hidden: string[];
  focus: Record<string, Focus>;
}

/** Keeps only what makes sense. `keys` are the photos that exist. */
export function cleanPhotos(raw: unknown, keys: string[]): PhotoChoices {
  const r = (raw ?? {}) as Record<string, unknown>;
  const has = new Set(keys);
  const list = (v: unknown) => [...new Set(Array.isArray(v) ? v.map(String) : [])].filter((k) => has.has(k));
  const entries = (v: unknown) => Object.entries(v && typeof v === 'object' ? v : {});
  const pct = (n: unknown) => Math.round(Math.min(100, Math.max(0, Number(n) || 0)));
  return {
    slots: Object.fromEntries(
      entries(r.slots)
        .filter(([s, k]) => has.has(String(k)) && SLOTS.some((x) => x.key === s && x.photo !== k))
        .map(([s, k]) => [s, String(k)])
    ),
    strip: list(r.strip),
    hidden: list(r.hidden),
    focus: Object.fromEntries(
      entries(r.focus).filter(([k, v]) => has.has(k) && Array.isArray(v) && v.length === 2).map(([k, v]) => [k, [pct(v[0]), pct(v[1])] as Focus])
    ),
  };
}

const choices = cleanPhotos(saved, Object.keys(PHOTOS));
export const isHidden = (k: string) => choices.hidden.includes(k);

/** The photo for a place on the site. */
export function photoFor(slot: string): PhotoKey {
  const s = SLOTS.find((x) => x.key === slot);
  if (!s) throw new Error(`No photo slot called "${slot}"`);
  const wanted = [choices.slots[slot], s.photo, 'hero-decks'] as (PhotoKey | undefined)[];
  return wanted.find((k) => k && !isHidden(k)) ?? s.photo;
}

/** The moving band of photos. Too few to fill a wide screen means the standard set. */
const visible = choices.strip.filter((k) => !isHidden(k)) as PhotoKey[];
export const STRIP: PhotoKey[] = visible.length >= 6 ? visible : ['dmc-2024-booth', 'raptors905-purple', 'portrait-decks', 'club-set', 'portrait-close', 'performance-wide', 'bastids-bbq', 'stage-wide'];

/** World final photos with a sponsor strip along the bottom, which is cropped away in large placements. */
const SPONSORED = new Set<string>(['hero-decks', 'stage-crowd', 'stage-wide', 'dmc-2024-booth', 'dmc-2024-hands', 'club-set', 'event-room']);
export const hasSponsorStrip = (k: string) => SPONSORED.has(k);

/** The point that must stay in the picture when it is cropped. */
const FOCUS: Record<string, Focus> = { 'raptors905-purple': [50, 24], ...choices.focus };
export const focusOf = (k: string): string | undefined => (FOCUS[k] ? `${FOCUS[k][0]}% ${FOCUS[k][1]}%` : undefined);
