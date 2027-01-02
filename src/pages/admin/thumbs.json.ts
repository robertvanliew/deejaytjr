import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import { PHOTOS, creditFor, type PhotoKey } from '../../data/photos';
import { NOTES } from '../../data/photoNotes';

/** Small versions of every photo for /admin/photos, made at build time so the editor needs no image server. */
export const prerender = true;
export const GET: APIRoute = async () =>
  new Response(
    JSON.stringify(
      await Promise.all(
        (Object.keys(PHOTOS) as PhotoKey[]).map(async (key) => ({
          key,
          title: NOTES[key]?.title ?? key,
          alt: PHOTOS[key].alt,
          credit: creditFor(key) ?? '',
          src: (await getImage({ src: PHOTOS[key].src, width: 480, format: 'webp' })).src,
        }))
      )
    ),
    { headers: { 'Content-Type': 'application/json' } }
  );
