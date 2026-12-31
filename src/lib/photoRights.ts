import { RIGHTS } from '../i18n/rights';

/**
 * Right-click on a picture: instead of the browser's "Save image as", her
 * photographs show who took them and how to license them.
 *
 * Worth stating plainly where someone will read it: this is a speed bump, not
 * protection. The file still travels to the browser, so it can be reached
 * through devtools or a screenshot, and nothing shown in a browser can be
 * withheld from the person viewing it. What it does is stop the reflex save,
 * which is how most unlicensed copies start, and turn it into a request or a
 * link. The rights also travel inside the files (lib/imageService.ts), and the
 * print originals stay with her team.
 *
 * Covers images, video and the record on the homepage, which is a canvas.
 * Right-click works as usual everywhere else, so copying an email address or
 * opening a link in a new tab is unaffected.
 */
const PICTURE = 'img, picture, canvas, video, .vbox-stage';

/** The photo's key is its file name: "/_astro/hero-decks.Ab12_x.webp". */
const keyFrom = (src: string) => decodeURIComponent(src).split('?').flatMap((s) => s.split('/')).map((s) => s.split('.')).findLast((p) => p.length > 1 && /^(jpe?g|webp|png|avif)$/i.test(p.at(-1)!.split('&')[0]!))?.[0];

export function photoRights() {
  let card: HTMLElement | null = null;
  const lang = document.documentElement.lang.toLowerCase();
  const s = RIGHTS[lang === 'pt-br' || lang === 'fr' ? lang : 'en'];
  const drop = () => { card?.remove(); card = null; };

  document.addEventListener('contextmenu', async (e) => {
    const t = e.target as Element | null;
    /* The menu key on a focused photo button targets the button, not its image. */
    const pic = t?.closest(PICTURE) ?? t?.closest('button[data-photo]')?.querySelector('img');
    if (!pic) return;
    e.preventDefault();
    drop();

    const record = pic.matches('canvas');
    const img = pic.matches('img') ? (pic as HTMLImageElement) : pic.querySelector('img');
    const key = record ? 'record' : keyFrom(img?.currentSrc || img?.src || '');
    const [notes, credits] = await Promise.all([import('../data/photoNotes'), import('../data/photoCredits')]).catch(() => [null, null]);
    const note = key ? (notes?.NOTES as Record<string, { title: string }> | undefined)?.[key] : undefined;
    /* Client logos and video thumbnails are not hers to license. */
    if ((!note && !record) || !('showPopover' in HTMLElement.prototype)) return;
    const title = record ? s.record : note!.title;
    const credit = record ? '' : credits?.PHOTO_CREDITS[key as never] ?? '';

    const el = document.createElement('div');
    card = el;
    el.className = 'rights';
    el.popover = 'auto';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-label', record ? s.cardRecord : s.card);
    const line = (tag: string, cls: string, text: string) => {
      const n = document.createElement(tag);
      n.className = cls;
      n.textContent = text;
      el.append(n);
      return n;
    };
    line('p', 'rights-t', record ? s.cardRecord : s.card);
    if (credit) line('p', 'rights-c', `${s.by} ${credit}`);
    const ask = line('a', 'rights-a', s.request) as HTMLAnchorElement;
    ask.href = `/photo-licensing?photo=${key}`;
    ask.dataset.title = title;
    ask.addEventListener('click', () => setTimeout(drop));
    if (!record) {
      const copy = line('button', 'rights-b', s.copy) as HTMLButtonElement;
      copy.type = 'button';
      copy.addEventListener('click', async () => {
        await navigator.clipboard?.writeText(`${location.origin}/photos#${key}`).then(() => {
          copy.textContent = s.copied;
          setTimeout(drop, 1100);
        }, () => { location.href = `/photos#${key}`; });
      });
    }
    /* Inside an open dialog the rest of the page is inert, so it goes there. */
    (t!.closest('dialog[open]') ?? document.body).append(el);
    el.addEventListener('toggle', (ev) => { if ((ev as ToggleEvent).newState === 'closed' && card === el) drop(); });
    el.showPopover();
    const at = e.clientX || e.clientY ? { x: e.clientX, y: e.clientY } : (() => { const r = pic.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })();
    el.style.left = `${Math.max(12, Math.min(at.x, innerWidth - el.offsetWidth - 12))}px`;
    el.style.top = `${Math.max(12, Math.min(at.y, innerHeight - el.offsetHeight - 12))}px`;
    ask.focus({ preventScroll: true });
    /* Scrolling away closes it, but not the tail of a scroll already under way. */
    setTimeout(() => addEventListener('scroll', () => { if (card === el) drop(); }, { once: true, passive: true, capture: true }), 500);
  });

  /* Dragging an image to the desktop saves it just as effectively. */
  document.addEventListener('dragstart', (e) => {
    if ((e.target as Element | null)?.closest?.('img, picture, canvas')) e.preventDefault();
  });
}
