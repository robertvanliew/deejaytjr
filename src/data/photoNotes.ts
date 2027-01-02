/**
 * Liner notes: what the photo viewer and /photos say about each picture.
 *
 * Pure data with no image imports, so the viewer can load it on first open
 * without pulling the photographs in with it.
 *
 * The rule for this file: only what the photograph shows or what is already
 * confirmed elsewhere on the site. A field nobody has confirmed is left out,
 * and people other than her are described, never named. Her own name goes in
 * each note once, in a normal sentence: enough for search, not stuffing.
 *
 * `spots` are places to look closer. x and y are percentages of the picture.
 */
import type { PhotoKey } from './photos';
import uploads from './editable/uploads.json';

export interface Spot { x: number; y: number; label: string; text: string }
export interface PhotoNote {
  title: string;
  note: string;
  event?: string;
  place?: string;
  year?: string;
  spots?: Spot[];
  link?: { label: string; href: string };
}

const PARIS = { event: 'Technics DMC World DJ Championships', place: 'Paris, France', year: '2024' };
const PARIS_LINK = { label: 'Play the routine that got her there', href: '/#three-peat' };
const BBQ = { event: 'Bastid’s BBQ', place: 'Toronto, Canada' };
const BBQ_LINK = { label: 'Hear her Bastid’s BBQ set', href: '/music' };
const R905 = { event: 'Raptors 905 Women’s Celebration Game', place: 'Paramount Fine Foods Centre, Mississauga' };
const R905_LINK = { label: 'Book her for an arena or corporate event', href: '/corporate-events' };
const CANADA26 = { event: 'DMC Canadian DJ Championships', place: 'The Rec Room Roundhouse, Toronto', year: '2026' };
const CANADA26_LINK = { label: 'How she ran the 2026 final', href: '/latest#dmc-canada-2026' };
const TOKYO = { event: 'Technics DMC World DJ Championships, 40th edition', place: 'Tokyo, Japan', year: '2025' };
const TOKYO_LINK = { label: 'Hosting the 40th world final', href: '/latest#dmc-world-2025' };
const RETREAT = { event: 'DJ Jazzy Jeff’s PLAYLIST Retreat', place: 'Delaware, USA', year: '2026' };
const RETREAT_LINK = { label: 'More on the retreat', href: '/latest#playlist' };
const RECORD_LINK = { label: 'See her full record', href: '/about' };

/** Photos added in /admin bring their own title and story. */
const added = Object.fromEntries(
  (uploads.items as { key: string; title: string; note?: string; alt: string; place?: string; year?: string }[]).map((u) => [
    u.key,
    { title: u.title, note: u.note || u.alt, place: u.place, year: u.year, link: RECORD_LINK } satisfies PhotoNote,
  ])
);

export const NOTES: Record<PhotoKey, PhotoNote> = {
  ...added,
  'event-room': {
    ...PARIS,
    title: 'Both hands, two decks',
    note: 'DEEJAY T-JR. mid-routine at the 2024 world final, carrying her third Canadian title in a row to Paris.',
    spots: [
      { x: 60, y: 79, label: 'Hand on the mixer', text: 'One hand cuts the sound in and out on the mixer while the other moves the record.' },
      { x: 92, y: 81, label: 'The long reach', text: 'The other hand is already on the second turntable, a full mixer away.' },
      { x: 36, y: 61, label: 'Who she was there for', text: 'The Canadian flag on her sleeve. She reached Paris as Canada’s national champion.' },
    ],
    link: PARIS_LINK,
  },
  'hero-decks': {
    ...PARIS,
    title: 'Eyes off the decks',
    note: 'DEEJAY T-JR. at the turntables in Paris, with a crowd gathered on stage behind her.',
    spots: [
      { x: 17, y: 88, label: 'Hands on clear vinyl', text: 'She plays clear records. The three title-winning routines were filmed on them too.' },
      { x: 38, y: 47, label: 'World final shirt', text: 'The back of the shirt behind her reads World Finals, Paris.' },
    ],
    link: PARIS_LINK,
  },
  'stage-crowd': {
    ...PARIS,
    title: 'Lining up the next sound',
    note: 'DEEJAY T-JR. at the 2024 world final in Paris, one hand on the mixer and one resting on the record.',
    spots: [
      { x: 45, y: 68, label: 'The mixer hand', text: 'This hand shapes the sound: every cut in a scratch is opened and closed here.' },
      { x: 65, y: 67, label: 'The record hand', text: 'Flat and light on the vinyl, ready to push or pull it by a few millimetres.' },
      { x: 24, y: 55, label: 'Team Canada', text: 'The flag on her sleeve. She was there as the reigning Canadian champion.' },
    ],
    link: PARIS_LINK,
  },
  'stage-wide': {
    ...PARIS,
    title: 'Feeling the room',
    note: 'One hand in the air, the other still on the record: DEEJAY T-JR. in front of the crowd at the 2024 world final.',
    spots: [
      { x: 57, y: 58, label: 'Her name on the front', text: 'DEEJAY T-JR., stitched on the hoodie she wore for the world final.' },
      { x: 83, y: 86, label: 'Never lets go', text: 'Even while she plays to the room, this hand stays on the record.' },
    ],
    link: PARIS_LINK,
  },
  'dmc-2024-booth': {
    ...PARIS,
    title: 'On camera at the world final',
    note: 'A film camera on one side, people watching from behind, and DEEJAY T-JR. with her attention on the record.',
    spots: [
      { x: 94, y: 50, label: 'The camera', text: 'The night was filmed. DMC World’s stream includes her set.' },
      { x: 46, y: 56, label: 'Her name on the front', text: 'DEEJAY T-JR., stitched on the hoodie she wore for the world final.' },
      { x: 24, y: 68, label: 'Team Canada', text: 'The Canadian flag on her sleeve, worn by the national champion.' },
    ],
    link: { label: 'Watch her on the world stage', href: '/watch' },
  },
  'dmc-2024-hands': {
    ...PARIS,
    title: 'Total focus',
    note: 'DEEJAY T-JR. with both hands down at the 2024 world final, and a photographer working right behind her.',
    spots: [
      { x: 61, y: 83, label: 'Record hand', text: 'Fingertips on the vinyl. The record is the instrument.' },
      { x: 59, y: 72, label: 'Another lens', text: 'A second photographer shooting from behind the decks.' },
    ],
    link: PARIS_LINK,
  },
  'club-set': {
    ...PARIS,
    title: 'The room in Paris',
    note: 'The view from the floor of the 2024 world final: hands up, balconies full, lights on the crowd.',
    spots: [
      { x: 56, y: 38, label: 'The crowd, on screen', text: 'The big screen is showing the audience back to itself.' },
      { x: 12, y: 32, label: 'The balconies', text: 'An old theatre, with ornate balconies down both sides of the floor.' },
    ],
    link: { label: 'Book her for a club or festival', href: '/clubs-and-festivals' },
  },
  'dmc-world-2024-jacket': {
    ...PARIS,
    title: 'Paris, on her back',
    note: 'The back of DEEJAY T-JR.’s hoodie reads DMC World Finals, Paris, France.',
    link: PARIS_LINK,
  },
  'early-set': {
    title: 'Her hands on the big screen',
    note: 'DEEJAY T-JR. under teal and red stage light, with a camera putting her hands on the screen behind her so the whole room can follow the scratching.',
    spots: [
      { x: 57, y: 47, label: 'The overhead shot', text: 'What a crowd needs to see at a turntable battle: the hands, live and larger than life.' },
    ],
    link: RECORD_LINK,
  },
  'goldie-2019': {
    title: 'Dwarfed by her own mixer',
    note: 'DEEJAY T-JR. competing at the 2019 Goldie Awards, with a close-up of the mixer filling the screen behind her.',
    event: 'Goldie Awards',
    year: '2019',
    spots: [
      { x: 51, y: 49, label: 'There she is', text: 'Behind the laptop, in braids, with a camera operator filming at the edge of the stage.' },
      { x: 13, y: 29, label: 'The pads', text: 'Lit pads on the mixer, each one ready to fire a sound.' },
    ],
    link: RECORD_LINK,
  },
  'bastids-bbq': {
    ...BBQ,
    title: 'Red top, straight stare',
    note: 'DEEJAY T-JR. behind the turntables at Bastid’s BBQ, the outdoor Toronto party run by Skratch Bastid.',
    link: BBQ_LINK,
  },
  'performance-wide': {
    ...BBQ,
    title: 'Smile up, hands moving',
    note: 'DEEJAY T-JR. smiles at someone off to the side while her right hand keeps working. Bastid’s BBQ, under the trees.',
    spots: [
      { x: 32, y: 78, label: 'Still playing', text: 'The smile is for the crowd. The hand on the record does not stop.' },
    ],
    link: { label: 'Book her for a private event', href: '/private-events' },
  },
  'portrait-decks': {
    ...BBQ,
    title: 'Reading the record',
    note: 'DEEJAY T-JR. looking down at the vinyl mid-set, outdoors in Toronto.',
    link: BBQ_LINK,
  },
  'portrait-booth': {
    ...BBQ,
    title: 'One ear on the next track',
    note: 'A hand to her headphones and a grin: DEEJAY T-JR. has heard what is coming before anyone else.',
    link: BBQ_LINK,
  },
  'portrait-close': {
    ...BBQ,
    title: 'Playing to the front row',
    note: 'DEEJAY T-JR. with one hand to her headphones, one on the record, and her eyes on the people in front of her.',
    link: BBQ_LINK,
  },
  'portrait-studio': {
    title: 'Off the decks',
    note: 'DEEJAY T-JR. with her arms up, away from the turntables.',
    link: { label: 'Read her story', href: '/about' },
  },
  'portrait-side': {
    ...BBQ,
    title: 'Purple light',
    note: 'The stage lights have come on and DEEJAY T-JR. has not looked up.',
    link: BBQ_LINK,
  },
  'portrait-turntable': {
    ...BBQ,
    title: 'The whole setup',
    note: 'DEEJAY T-JR. with two turntables, a mixer and a laptop on flight cases. Everything she needs for an outdoor stage.',
    link: { label: 'See the stage plot and rider', href: '/press#tech' },
  },
  'portrait-vertical': {
    title: 'Across the mixer',
    note: 'DEEJAY T-JR. laughing as she reaches for the far deck at an outdoor daytime set.',
    link: { label: 'Book her for a private event', href: '/private-events' },
  },
  'raptors905-purple': {
    ...R905,
    title: 'In the 905 jersey',
    note: 'DEEJAY T-JR. courtside in a Raptors 905 jersey. The headset keeps her in touch with the game crew while she plays.',
    spots: [
      { x: 58, y: 34, label: 'The headset', text: 'At a live game the music follows the play, so she works on a headset.' },
    ],
    link: R905_LINK,
  },
  'raptors905-black': {
    ...R905,
    title: 'Ready courtside',
    note: 'DEEJAY T-JR. at the Raptors 905 DJ booth with the seats still empty.',
    link: R905_LINK,
  },
  'raptors905-booth': {
    ...R905,
    title: 'Her booth on the arena floor',
    note: 'DEEJAY T-JR. at the Raptors 905 DJ booth, courtside, with the whole arena behind her.',
    link: R905_LINK,
  },
  'raptors905-jumbotron': {
    ...R905,
    title: 'Her name on the scoreboard',
    note: 'The arena screen introduces guest DJ DEEJAY T-JR. during the first quarter.',
    spots: [
      { x: 56, y: 36, label: 'Top billing', text: 'Raptors 905 Women’s Celebration Game, featuring guest DJ DEEJAY T-JR.' },
      { x: 43, y: 49, label: 'The score', text: 'Raptors 905 lead the Blue Coats 10 to 8, with 8:10 left in the first quarter.' },
    ],
    link: R905_LINK,
  },
  'dmc-canada-2026-host': {
    ...CANADA26,
    title: 'Hosting the national final',
    note: 'DEEJAY T-JR. on the microphone at the championship she won three times. In 2026 she ran it.',
    link: CANADA26_LINK,
  },
  'dmc-canada-2026-mic': {
    ...CANADA26,
    title: 'Between rounds',
    note: 'DEEJAY T-JR. with a microphone in one hand and a phone in the other, keeping the night moving.',
    link: CANADA26_LINK,
  },
  'dmc-canada-2026-champion': {
    ...CANADA26,
    title: 'Handing over the title',
    note: 'DEEJAY T-JR. on stage with the 2026 Canadian champion, who is holding up the plaque.',
    spots: [
      { x: 74, y: 25, label: 'The plaque', text: 'DMC Canada Champion 2026.' },
    ],
    link: CANADA26_LINK,
  },
  'dmc-canada-2026-prize': {
    ...CANADA26,
    title: 'A turntable for a turntablist',
    note: 'DEEJAY T-JR. presenting a Pioneer DJ PLX-CRSS12 turntable on stage at the 2026 final.',
    link: CANADA26_LINK,
  },
  'dmc-canada-2026-group': {
    ...CANADA26,
    title: 'After the final',
    note: 'DEEJAY T-JR. with judges, competitors and the new champion once the title was decided.',
    spots: [
      { x: 66, y: 61, label: 'The new champion', text: 'Holding the 2026 plaque.' },
    ],
    link: CANADA26_LINK,
  },
  'dmc-world-2025-host-flyer': {
    ...TOKYO,
    title: '“I’m a host”',
    note: 'The official flyer announcing DEEJAY T-JR. as a host of the first DMC world final held in Asia.',
    link: TOKYO_LINK,
  },
  'dmc-world-2025-lineup-flyer': {
    ...TOKYO,
    title: 'On the world final line-up',
    note: 'The official 2025 poster, with DEEJAY T-JR. named among the four hosts.',
    spots: [
      { x: 70, y: 85, label: 'Hosted by', text: 'Craze, DJ Babu, Darthreider and DEEJAY T-JR.' },
    ],
    link: TOKYO_LINK,
  },
  'playlist-retreat-point': {
    ...RETREAT,
    title: 'You, next',
    note: 'DEEJAY T-JR. pointing down the lens at DJ Jazzy Jeff’s invitation-only retreat.',
    link: RETREAT_LINK,
  },
  'playlist-retreat-wall': {
    ...RETREAT,
    title: 'The PLAYLIST wall',
    note: 'DEEJAY T-JR. with the retreat’s sign, in front of its full graffiti mural.',
    link: RETREAT_LINK,
  },
  'playlist-retreat-sign': {
    ...RETREAT,
    title: 'On the list',
    note: 'DEEJAY T-JR. holding the sign at DJ Jazzy Jeff’s invitation-only retreat.',
    link: RETREAT_LINK,
  },
  'proof-2024': {
    title: 'The third title',
    note: 'DMC Canada’s own results graphic: first place, DEEJAY T-JR., Toronto.',
    event: 'DMC Canada DJ Championships',
    year: '2024',
    link: { label: 'Play the winning routine', href: '/#three-peat' },
  },
  'proof-2023': {
    title: 'The second title',
    note: 'The official 2023 results: first place, DEEJAY T-JR., Toronto.',
    event: 'DMC Canada DJ Championships',
    year: '2023',
    link: { label: 'Play the winning routine', href: '/#three-peat' },
  },
  'proof-2022': {
    title: 'The first title',
    note: 'The official 2022 results: Canadian national champion, DEEJAY T-JR.',
    event: 'DMC World Canadian National Championship',
    year: '2022',
    link: { label: 'Play the winning routine', href: '/#three-peat' },
  },
};
