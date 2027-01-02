import saved from '../data/editable/look.json';

/**
 * The site's colours and heading font, chosen in /admin/look.
 *
 * She picks two colours, a dark background and an accent. Every other tone on
 * the site is worked out from those two, in the same proportions as the
 * original palette, so a new pair still looks like one design. `problems`
 * refuses any pair that would make text hard to read: that protects visitors,
 * and accessibility and search along with them.
 *
 * Runs in the build, on the server and in the editor's live preview. Nothing
 * here throws: an unusable file means the original look, never a broken build.
 */
export type Headings = 'modern' | 'classic' | 'clean';
export interface Look { background: string; accent: string; headings: Headings }

export const ORIGINAL: Look = { background: '#0e0d0c', accent: '#d5c9b1', headings: 'modern' };

export const PRESETS: { name: string; background: string; accent: string }[] = [
  { name: 'Original sand', background: '#0e0d0c', accent: '#d5c9b1' },
  { name: 'Gold', background: '#100e0a', accent: '#e0b75a' },
  { name: 'Logo teal', background: '#0a1012', accent: '#9fc4cd' },
  { name: 'Rose', background: '#120c0e', accent: '#e8b6bc' },
  { name: 'Coral', background: '#110c0b', accent: '#f0937f' },
  { name: 'Violet', background: '#0e0c13', accent: '#c5b4f0' },
  { name: 'Silver', background: '#0c0d0f', accent: '#d2d6dc' },
];

export const FONTS: { key: Headings; name: string; note: string }[] = [
  { key: 'modern', name: 'Modern', note: 'Wide and bold. The font on the site now.' },
  { key: 'classic', name: 'Classic', note: 'The elegant serif from the earlier version of the site.' },
  { key: 'clean', name: 'Clean', note: 'The same font as the paragraphs, only heavier.' },
];

const HEX = /^#[0-9a-f]{6}$/;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) => '#' + c.map((v) => Math.round(Math.min(255, Math.max(0, v))).toString(16).padStart(2, '0')).join('');
/** `t` of b mixed into a. */
export const mix = (a: string, b: string, t: number) => {
  const y = rgb(b);
  return hex(rgb(a).map((v, i) => v + (y[i]! - v) * t));
};
const lum = (h: string) => {
  const [r, g, b] = rgb(h).map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [lum(a), lum(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const alpha = (h: string, a: number) => `rgba(${rgb(h).join(', ')}, ${a})`;

/** Every colour token in tokens.css, from the two she chose. */
export function tokens(l: Look): Record<string, string> {
  const { background: bg, accent } = l;
  const bone = mix('#ffffff', accent, 0.3);
  const dark = mix('#000000', accent, 0.1);
  return {
    '--ink': bg,
    '--ink-2': mix(bg, accent, 0.035),
    '--panel': mix(bg, accent, 0.06),
    '--surface': mix(bg, accent, 0.1),
    '--tan': accent,
    '--tan-band': accent,
    '--tan-lift': mix(accent, '#ffffff', 0.36),
    '--tan-deep': mix(accent, '#000000', 0.15),
    '--bone': bone,
    '--body': mix(bg, bone, 0.82),
    '--muted': mix(bg, bone, 0.6),
    '--on-tan': dark,
    '--on-tan-strong': mix('#000000', accent, 0.24),
    '--on-tan-soft': mix('#000000', accent, 0.32),
    '--field-on-tan': bone,
    '--hairline': alpha(accent, 0.13),
    '--hairline-soft': alpha(accent, 0.08),
    '--panel-hover': alpha(accent, 0.035),
    '--spot': alpha(accent, 0.07),
  };
}

/** Why a pair cannot be used, in plain words. Empty means it can. */
export function problems(l: Look): string[] {
  const t = tokens(l) as Record<string, string>;
  const out: string[] = [];
  if (lum(l.background) > 0.03) out.push('The background needs to be darker. Your photos are shot in dark rooms, so the page around them has to stay dark.');
  const weak = [['--body', '--surface'], ['--muted', '--panel'], ['--tan', '--surface'], ['--on-tan-soft', '--tan-band']]
    .some(([a, b]) => contrast(t[a!]!, t[b!]!) < 4.5);
  if (!out.length && weak) out.push('The accent colour needs to be lighter. Text and buttons would be hard to read.');
  return out;
}

/** The closest pair that can be read. */
export function readable(l: Look): Look {
  let { background, accent } = l;
  for (let i = 0; i < 60 && lum(background) > 0.03; i++) background = mix(background, '#000000', 0.06);
  for (let i = 0; i < 60 && problems({ ...l, background, accent }).length; i++) accent = mix(accent, '#ffffff', 0.05);
  return { ...l, background, accent };
}

/** Anything at all in, a usable look out. */
export function cleanLook(raw: unknown): Look {
  const r = (raw ?? {}) as Record<string, unknown>;
  const colour = (v: unknown, d: string) => (HEX.test(String(v).toLowerCase()) ? String(v).toLowerCase() : d);
  const l: Look = {
    background: colour(r.background, ORIGINAL.background),
    accent: colour(r.accent, ORIGINAL.accent),
    headings: FONTS.some((f) => f.key === r.headings) ? (r.headings as Headings) : ORIGINAL.headings,
  };
  return problems(l).length ? { ...ORIGINAL, headings: l.headings } : l;
}

const isOriginal = (l: Look) => l.background === ORIGINAL.background && l.accent === ORIGINAL.accent;

export const LOOK = cleanLook(saved);
/** Empty for the original colours, which tokens.css already holds. `html:root` outranks its `:root`. */
export const lookCss = (l: Look) =>
  isOriginal(l) ? '' : `html:root{${Object.entries(tokens(l)).map(([k, v]) => `${k}:${v}`).join(';')}}`;
