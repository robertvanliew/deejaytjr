import type { APIRoute } from 'astro';
import { getImage } from 'astro:assets';
import { PHOTOS } from '../data/photos';
import { PHOTO_SETS } from '../data/photoSets';
import { SITE } from '../data/site';

/** Google's image sitemap for /photos. Listed in robots.txt. Only locations:
    Google dropped the title, caption and licence tags in 2022. */
export const prerender = true;

export const GET: APIRoute = async () => {
  const urls = await Promise.all(
    PHOTO_SETS.flatMap((s) => s.photos).map(async (key) => {
      const src = PHOTOS[key].src;
      const img = await getImage({ src, width: Math.min(1800, src.width), format: 'webp' });
      return new URL(img.src, SITE.url).href;
    })
  );
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE.url}/photos</loc>
${urls.map((u) => `    <image:image><image:loc>${u.replace(/&/g, '&amp;')}</image:loc></image:image>`).join('\n')}
  </url>
</urlset>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
