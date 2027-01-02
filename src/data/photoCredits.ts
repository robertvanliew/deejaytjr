/**
 * Who took each photograph. Shown wherever the picture is shown at size, sent
 * to Google as its creator, and written into the image files themselves
 * (lib/imageService.ts), which is why this file never imports the photographs.
 *
 * DMC photography is Jeff Straw; Bastid's BBQ is Joanna Foz-Dait (both
 * client-confirmed, Oct 2026). An empty name means the photographer has not
 * been named yet: see ASSETS-NEEDED.md. Every photo needs a line, and its key
 * is its file name in src/assets/photos.
 */
import type { PhotoKey } from './photos';
import uploads from './editable/uploads.json';

export const PHOTO_CREDITS: Record<PhotoKey, string> = {
  ...Object.fromEntries((uploads.items as { key: string; credit?: string }[]).map((u) => [u.key, u.credit ?? ''])),
  'hero-decks': 'Jeff Straw',
  'stage-crowd': 'Jeff Straw',
  'stage-wide': 'Jeff Straw',
  'dmc-2024-booth': 'Jeff Straw',
  'dmc-2024-hands': 'Jeff Straw',
  'performance-wide': 'Joanna Foz-Dait',
  'club-set': 'Jeff Straw',
  'event-room': 'Jeff Straw',
  'bastids-bbq': 'Joanna Foz-Dait',
  'goldie-2019': '',
  'early-set': '',
  'portrait-decks': 'Joanna Foz-Dait',
  'portrait-booth': 'Joanna Foz-Dait',
  'portrait-close': 'Joanna Foz-Dait',
  'portrait-studio': 'Joanna Foz-Dait',
  'portrait-side': 'Joanna Foz-Dait',
  'portrait-turntable': 'Joanna Foz-Dait',
  'portrait-vertical': '',
  'proof-2024': '',
  'proof-2023': '',
  'proof-2022': '',
  'raptors905-purple': 'DJ Andre905',
  'raptors905-black': 'DJ Andre905',
  'raptors905-booth': 'DJ Andre905',
  'raptors905-jumbotron': 'DJ Andre905',
  'dmc-canada-2026-host': '',
  'dmc-canada-2026-mic': 'Raisedwithfilm',
  'dmc-canada-2026-champion': 'Raisedwithfilm',
  'dmc-canada-2026-prize': 'Raisedwithfilm',
  'dmc-canada-2026-group': 'Raisedwithfilm',
  'dmc-world-2025-host-flyer': '',
  'dmc-world-2025-lineup-flyer': '',
  'playlist-retreat-point': '',
  'playlist-retreat-wall': '',
  'playlist-retreat-sign': '',
  'dmc-world-2024-jacket': 'Jeff Straw',
};
