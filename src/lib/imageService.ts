import type { LocalImageService } from 'astro';
import sharpService from 'astro/assets/services/sharp';
import { PHOTO_CREDITS } from '../data/photoCredits';

/**
 * Astro's own image service, plus the rights written into every photograph.
 *
 * Page data (lib/schema.ts) tells Google who took a picture and how to license
 * it, but it stays behind when the file is copied. These are the IPTC and PLUS
 * fields Google documents for the same facts, stored inside the WebP, so a
 * saved copy still says whose it is and where to ask. It also states the ban on
 * AI training that is in the terms of use.
 *
 * Small renditions are left alone: about 1 KB is nothing on a full-size photo
 * and noticeable on a thumbnail.
 */
const SITE = 'https://www.deejaytjr.com';
const MIN_WIDTH = 640;

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function packet(key: string, credit: string) {
  return (
    `<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">` +
    `<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/"` +
    ` xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/" xmlns:plus="http://ns.useplus.org/ldf/xmp/1.0/">` +
    `<dc:rights><rdf:Alt><rdf:li xml:lang="x-default">All rights reserved. Permission is required to reuse this photograph.</rdf:li></rdf:Alt></dc:rights>` +
    (credit
      ? `<dc:creator><rdf:Seq><rdf:li>${esc(credit)}</rdf:li></rdf:Seq></dc:creator><photoshop:Credit>${esc(credit)}</photoshop:Credit>`
      : '') +
    `<xmpRights:Marked>True</xmpRights:Marked>` +
    `<xmpRights:WebStatement>${SITE}/photo-licensing</xmpRights:WebStatement>` +
    `<plus:Licensor><rdf:Seq><rdf:li rdf:parseType="Resource"><plus:LicensorURL>${SITE}/photo-licensing?photo=${key}</plus:LicensorURL></rdf:li></rdf:Seq></plus:Licensor>` +
    `<plus:DataMining>http://ns.useplus.org/ldf/vocab/DMI-PROHIBITED-AIMLTRAINING</plus:DataMining>` +
    `</rdf:Description></rdf:RDF></x:xmpmeta>`
  );
}

/**
 * Adds an XMP chunk to a WebP without touching the picture. A WebP is a list of
 * chunks; metadata needs the "extended" header (VP8X), which carries the size
 * of the canvas and a flag for each kind of extra chunk.
 */
export function withXmp(webp: Uint8Array, xmp: string, width: number, height: number): Uint8Array {
  const src = Buffer.from(webp.buffer, webp.byteOffset, webp.byteLength);
  if (src.toString('latin1', 0, 4) !== 'RIFF' || src.toString('latin1', 8, 12) !== 'WEBP') return webp;
  const XMP_FLAG = 0x04;
  const ALPHA_FLAG = 0x10;
  const chunk = (id: string, data: Buffer) => {
    const head = Buffer.alloc(8);
    head.write(id, 'latin1');
    head.writeUInt32LE(data.length, 4);
    return Buffer.concat([head, data, Buffer.alloc(data.length % 2)]);
  };

  const first = src.toString('latin1', 12, 16);
  let body = Buffer.from(src.subarray(12));
  if (first === 'VP8X') {
    body[8] = body[8]! | XMP_FLAG;
  } else {
    const x = Buffer.alloc(10);
    /* Lossless files carry their own alpha bit; plain VP8 has no alpha. */
    x[0] = XMP_FLAG | (first === 'VP8L' && src.readUInt32LE(21) & (1 << 28) ? ALPHA_FLAG : 0);
    x.writeUIntLE(width - 1, 4, 3);
    x.writeUIntLE(height - 1, 7, 3);
    body = Buffer.concat([chunk('VP8X', x), body]);
  }
  body = Buffer.concat([body, chunk('XMP ', Buffer.from(xmp, 'utf8'))]);
  const head = Buffer.from(src.subarray(0, 12));
  head.writeUInt32LE(body.length + 4, 4);
  return Buffer.concat([head, body]);
}

/** "/_astro/hero-decks.Ab12.jpg" and the dev server's "/@fs/…/hero-decks.jpg?…" are both hero-decks. */
const keyOf = (src: string) => src.split('?')[0]!.split('/').pop()!.split('.')[0]!;

const service: LocalImageService = {
  ...sharpService,
  async transform(input, options, config) {
    const out = await sharpService.transform(input, options, config);
    const key = keyOf(String(options.src));
    if (out.format !== 'webp' || !(key in PHOTO_CREDITS)) return out;
    const { default: sharp } = await import('sharp');
    const { width = 0, height = 0 } = await sharp(out.data).metadata();
    if (width < MIN_WIDTH) return out;
    return { ...out, data: withXmp(out.data, packet(key, PHOTO_CREDITS[key as keyof typeof PHOTO_CREDITS]), width, height) };
  },
};
export default service;
