import { ADDED, type PhotoKey } from './photos';
import { isHidden } from './photoSlots';

/** Chapters of /photos, strongest credential first. Also feeds the image sitemap. */
interface PhotoSet { id: string; title: string; lede: string; photos: PhotoKey[] }

const SETS: PhotoSet[] = [
  { id: 'new', title: 'New photos', lede: 'The latest pictures of DEEJAY T-JR.', photos: ADDED },
  {
    id: 'dmc-world-finals-paris-2024',
    title: 'DMC World Finals, Paris, 2024',
    lede: 'She arrived as Canada’s champion for the third year in a row. This is what the world stage looked like from both sides of the decks.',
    photos: ['event-room', 'stage-crowd', 'club-set', 'dmc-2024-booth', 'hero-decks', 'stage-wide', 'dmc-2024-hands', 'dmc-world-2024-jacket'],
  },
  {
    id: 'bastids-bbq-toronto',
    title: 'Bastid’s BBQ, Toronto',
    lede: 'Outdoors, with no judges. The same skill, pointed at a party.',
    photos: ['performance-wide', 'portrait-decks', 'portrait-booth', 'bastids-bbq', 'portrait-close', 'portrait-turntable', 'portrait-side'],
  },
  {
    id: 'raptors-905-mississauga',
    title: 'Raptors 905, Mississauga',
    lede: 'Guest DJ for the Women’s Celebration Game at Paramount Fine Foods Centre, playing courtside.',
    photos: ['raptors905-jumbotron', 'raptors905-purple', 'raptors905-booth', 'raptors905-black'],
  },
  {
    id: 'dmc-canada-2026',
    title: 'Running the DMC Canada final, 2026',
    lede: 'The title she won three times, from the other side: she put on the night and hosted it.',
    photos: ['dmc-canada-2026-mic', 'dmc-canada-2026-champion', 'dmc-canada-2026-host', 'dmc-canada-2026-prize', 'dmc-canada-2026-group'],
  },
  {
    id: 'dmc-world-tokyo-2025',
    title: 'Hosting the world final, Tokyo, 2025',
    lede: 'The official flyers for the 40th DMC World Championships, the first held in Asia.',
    photos: ['dmc-world-2025-host-flyer', 'dmc-world-2025-lineup-flyer'],
  },
  {
    id: 'playlist-retreat-2026',
    title: 'PLAYLIST Retreat, 2026',
    lede: 'At DJ Jazzy Jeff’s invitation-only retreat.',
    photos: ['playlist-retreat-wall', 'playlist-retreat-point', 'playlist-retreat-sign'],
  },
  {
    id: 'more',
    title: 'More from the stage',
    lede: 'Battles, daylight sets and a moment off the decks.',
    photos: ['goldie-2019', 'early-set', 'portrait-vertical', 'portrait-studio'],
  },
];

/** Without the photos hidden in /admin/photos, or any chapter that leaves empty. */
export const PHOTO_SETS = SETS.map((s) => ({ ...s, photos: s.photos.filter((k) => !isHidden(k)) })).filter((s) => s.photos.length);
