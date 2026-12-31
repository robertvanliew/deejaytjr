/**
 * Photo viewer: every photograph on a page becomes one browsable set.
 *
 * Next and previous by button, arrow key or swipe; liner notes beside the
 * picture; and points on the picture that zoom in and explain a detail. Built
 * on <dialog>, so the focus trap, Escape and the inert page are the browser's.
 *
 * Opening adds a history entry, so the browser's Back (and a phone's back
 * gesture) closes the photo instead of leaving the page, and coming back from a
 * link in the notes reopens the photo it was on.
 *
 * Triggers are `button[data-photo]` (Photo.astro and PhotoMarquee.astro). The
 * notes are fetched on first open, so pages do not carry them.
 */
import type { PhotoNote } from '../data/photoNotes';
import { leavingPhoto } from './goBack';

interface Shot { key: string; full: string; ratio: number; alt: string; credit: string }

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const EASE = 'cubic-bezier(.23, 1, .32, 1)';
const icon = (d: string) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="${d}"/></svg>`;

export function photoViewer() {
  const triggers = [...document.querySelectorAll<HTMLButtonElement>('button[data-photo]')].filter((b) => !b.dataset.pv);
  if (!triggers.length) return;

  /* The marquee holds two copies of its photos and a page can show the same
     picture twice. Each photograph is in the set once. */
  const shots: Shot[] = [];
  for (const b of triggers) {
    b.dataset.pv = '1';
    const key = b.dataset.photo!;
    if (shots.some((s) => s.key === key)) continue;
    shots.push({
      key,
      full: b.dataset.full!,
      ratio: Number(b.dataset.w) / Number(b.dataset.h) || 1.5,
      alt: b.dataset.alt ?? '',
      credit: b.dataset.credit ?? '',
    });
  }

  let notes: Record<string, PhotoNote> | null = null;
  const loadNotes = async () => (notes ??= (await import('../data/photoNotes')).NOTES as Record<string, PhotoNote>);

  let dlg: HTMLDialogElement | null = null;
  let i = 0;
  let closing = false;
  let lastOpener: HTMLElement | null = null;
  const q = <T extends HTMLElement>(s: string) => dlg!.querySelector<T>(s)!;
  /* On /photos the address follows the picture, so one can be shared. */
  const linkable = Boolean(document.querySelector('[data-photo-page]'));

  const build = () => {
    dlg = document.createElement('dialog');
    dlg.className = 'pv';
    dlg.setAttribute('aria-label', 'Photographs of DEEJAY T-JR.');
    dlg.innerHTML = `
      <div class="pv-body">
        <div class="pv-frame">
          <div class="pv-zoom"><img class="pv-thumb" alt="" aria-hidden="true"><img class="pv-full" alt=""></div>
          <div class="pv-dots"></div>
          <div class="pv-detail" hidden><p></p><button type="button">Whole photo</button></div>
        </div>
        <section class="pv-notes" aria-label="About this photograph">
          <h2></h2>
          <p class="pv-text"></p>
          <ul class="pv-spots"></ul>
          <dl class="pv-facts"></dl>
          <a class="pv-link"></a>
          <a class="pv-licence">Request a licence</a>
        </section>
      </div>
      <button class="pv-btn pv-prev" type="button" aria-label="Previous photo">${icon('M15 5l-7 7 7 7')}</button>
      <button class="pv-btn pv-next" type="button" aria-label="Next photo">${icon('M9 5l7 7-7 7')}</button>
      <button class="pv-back" type="button">${icon('M20 12H4M10 6l-6 6 6 6')}<span>Back</span></button>
      <p class="pv-count" aria-hidden="true"></p>
      <button class="pv-btn pv-close" type="button" aria-label="Close photos">${icon('M6 6l12 12M18 6L6 18')}</button>
      <p class="sr-only" role="status"></p>`;
    document.body.append(dlg);

    q('.pv-prev').addEventListener('click', () => go(-1));
    q('.pv-next').addEventListener('click', () => go(1));
    q('.pv-close').addEventListener('click', close);
    q('.pv-back').addEventListener('click', close);
    q('.pv-detail button').addEventListener('click', () => look(-1));
    dlg.addEventListener('cancel', (e) => {
      e.preventDefault();
      if (q('.pv-frame').hasAttribute('data-close')) look(-1);
      else close();
    });
    dlg.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t === dlg || t.classList.contains('pv-body')) close();
    });
    q<HTMLAnchorElement>('.pv-link').addEventListener('click', (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
      const to = q<HTMLAnchorElement>('.pv-link');
      leavingPhoto(to.href, q('.pv-notes h2').textContent ?? '');
      /* A link to this same page would leave the dialog on top of the place it
         was meant to go. Any other page can keep it: Back finds it open. */
      if (to.pathname === location.pathname) { lastOpener = null; finish(); }
    });
    dlg.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
    });

    let x = 0, y = 0, down = false;
    const frame = q('.pv-frame');
    frame.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') { down = true; x = e.clientX; y = e.clientY; } });
    frame.addEventListener('pointercancel', () => { down = false; });
    addEventListener('pointerup', (e) => {
      if (!down) return;
      down = false;
      const dx = e.clientX - x;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(e.clientY - y) * 1.4) go(dx < 0 ? 1 : -1);
    });
    const many = shots.length > 1;
    q('.pv-prev').hidden = q('.pv-next').hidden = !many;
  };

  /** Zoom to a point and explain it. -1 returns to the whole photograph. */
  const look = (n: number) => {
    const spot = notes?.[shots[i]!.key]?.spots?.[n];
    const frame = q('.pv-frame');
    const detail = q('.pv-detail');
    const zoom = q('.pv-zoom');
    dlg!.querySelectorAll('.pv-spots button').forEach((b, j) => b.setAttribute('aria-pressed', String(j === n)));
    if (!spot) {
      const inside = detail.contains(document.activeElement);
      zoom.style.transform = '';
      frame.removeAttribute('data-close');
      detail.hidden = true;
      if (inside) (dlg!.querySelector<HTMLElement>('.pv-dot') ?? q('.pv-next')).focus();
      return;
    }
    /* Centre the point as far as the edges of the picture allow. It aims a
       little above the middle, because the caption covers the bottom. */
    const z = 2.3;
    const shift = (at: number, to: number) => Math.min(0, Math.max(100 - 100 * z, to - at * z));
    zoom.style.transformOrigin = '0 0';
    zoom.style.transform = `translate(${shift(spot.x, 50)}%, ${shift(spot.y, 42)}%) scale(${z})`;
    frame.setAttribute('data-close', '');
    q('.pv-detail p').textContent = spot.text;
    detail.hidden = false;
    q('[role="status"]').textContent = `${spot.label}. ${spot.text}`;
    if ((document.activeElement as HTMLElement)?.classList.contains('pv-dot')) q('.pv-detail button').focus();
    if (dlg!.scrollTop > 0) dlg!.scrollTo({ top: 0, behavior: reduced() ? 'auto' : 'smooth' });
  };

  const show = () => {
    const s = shots[i]!;
    const n = notes?.[s.key];
    look(-1);
    q('.pv-frame').style.setProperty('--arn', String(s.ratio));
    dlg!.scrollTop = 0;

    const thumb = q<HTMLImageElement>('.pv-thumb');
    const small = triggers.find((t) => t.dataset.photo === s.key)?.querySelector('img');
    if (small?.currentSrc) thumb.src = small.currentSrc;
    else thumb.removeAttribute('src');

    /* A fresh element each time: reusing one would flash the last picture. */
    const full = document.createElement('img');
    full.className = 'pv-full';
    full.alt = s.alt;
    full.draggable = false;
    full.addEventListener('load', () => full.classList.add('in'), { once: true });
    full.src = s.full;
    q('.pv-full').replaceWith(full);

    q('.pv-count').textContent = `${i + 1} of ${shots.length}`;
    q('.pv-notes h2').textContent = n?.title ?? '';
    q('.pv-text').textContent = n?.note ?? s.alt;

    const dots = q('.pv-dots');
    const list = q('.pv-spots');
    dots.replaceChildren();
    list.replaceChildren();
    n?.spots?.forEach((p, j) => {
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'pv-dot';
      dot.style.left = `${p.x}%`;
      dot.style.top = `${p.y}%`;
      dot.setAttribute('aria-label', `Look closer: ${p.label}`);
      dot.addEventListener('click', () => look(j));
      dots.append(dot);

      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = p.label;
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => look(b.getAttribute('aria-pressed') === 'true' ? -1 : j));
      for (const [ev, on] of [['pointerenter', true], ['pointerleave', false], ['focus', true], ['blur', false]] as const)
        b.addEventListener(ev, () => dot.classList.toggle('hot', on));
      li.append(b);
      list.append(li);
    });

    const facts = q('.pv-facts');
    facts.replaceChildren();
    for (const [k, v] of [['Event', n?.event], ['Where', n?.place], ['Year', n?.year], ['Photograph', s.credit]]) {
      if (!v) continue;
      const row = document.createElement('div');
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = k!;
      dd.textContent = v;
      row.append(dt, dd);
      facts.append(row);
    }

    const link = q<HTMLAnchorElement>('.pv-link');
    link.hidden = !n?.link;
    if (n?.link) { link.href = n.link.href; link.textContent = n.link.label; }

    const ask = q<HTMLAnchorElement>('.pv-licence');
    ask.href = `/photo-licensing?photo=${s.key}`;
    ask.dataset.title = n?.title ?? '';

    q('[role="status"]').textContent = `Photo ${i + 1} of ${shots.length}. ${n?.title ?? ''}`;
    history.replaceState({ ...history.state, pv: s.key }, '', linkable ? `#${s.key}` : undefined);

    for (const d of [1, -1]) new Image().src = shots[(i + d + shots.length) % shots.length]!.full;
  };

  const go = (d: number) => {
    if (shots.length < 2 || closing) return;
    i = (i + d + shots.length) % shots.length;
    show();
    if (reduced()) return;
    for (const s of ['.pv-frame', '.pv-notes'])
      q(s).animate([{ opacity: 0, transform: `translateX(${d * 40}px)` }, { opacity: 1, transform: 'none' }], { duration: 320, easing: EASE });
  };

  const onScreen = (key: string) =>
    triggers.find((t) => {
      if (t.dataset.photo !== key) return false;
      const r = t.getBoundingClientRect();
      return r.width && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
    });
  const invert = (from: DOMRect, to: DOMRect) =>
    `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${from.width / to.width}, ${from.height / to.height})`;

  const open = async (btn: HTMLElement | null, key: string, fresh = true) => {
    /* Without the notes the photo and the way to the next one still work. */
    await loadNotes().catch(() => null);
    if (!dlg) build();
    if (dlg!.open) return;
    lastOpener = btn;
    i = Math.max(0, shots.findIndex((s) => s.key === key));
    const from = btn?.getBoundingClientRect();
    document.documentElement.classList.add('pv-open');
    dlg!.showModal();
    if (fresh) history.pushState({ pv: key, pushed: true }, '');
    show();
    (shots.length > 1 ? q('.pv-next') : q('.pv-close')).focus({ preventScroll: true });
    if (reduced() || !from?.width) return;
    const frame = q('.pv-frame');
    frame.style.transformOrigin = '0 0';
    frame.animate([{ transform: invert(from, frame.getBoundingClientRect()) }, { transform: 'none' }], { duration: 460, easing: EASE });
    q('.pv-notes').animate([{ opacity: 0, transform: 'translateX(-24px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: 160, easing: EASE, fill: 'backwards' });
  };

  const finish = () => {
    dlg!.close();
    dlg!.getAnimations({ subtree: true }).forEach((a) => a.cancel());
    document.documentElement.classList.remove('pv-open');
    closing = false;
  };
  /** Every way out goes through history, so Back never finds a stale entry. */
  const close = () => {
    if (closing || !dlg?.open) return;
    if (history.state?.pushed) { history.back(); return; }
    const { pv: _, ...rest } = history.state ?? {};
    history.replaceState(rest, '', linkable ? location.pathname + location.search : undefined);
    shut();
  };
  const shut = () => {
    if (closing || !dlg?.open) return;
    closing = true;
    look(-1);
    const back = onScreen(shots[i]!.key);
    const done = () => { finish(); (back ?? lastOpener)?.focus({ preventScroll: true }); };
    if (reduced()) return done();
    if (back) {
      const frame = q('.pv-frame');
      frame.style.transformOrigin = '0 0';
      frame.animate([{ transform: 'none' }, { transform: invert(back.getBoundingClientRect(), frame.getBoundingClientRect()) }], { duration: 320, easing: EASE, fill: 'forwards' });
    }
    dlg.animate([{ opacity: 1 }, { opacity: 0 }], { duration: back ? 320 : 180, easing: 'ease-in', fill: 'forwards' }).finished.then(done, done);
  };

  for (const b of triggers) {
    b.addEventListener('click', () => open(b, b.dataset.photo!));
    /* Warm the notes as soon as someone looks interested. */
    b.addEventListener('pointerenter', () => { loadNotes().catch(() => null); }, { once: true });
  }
  const has = (key?: string) => shots.some((s) => s.key === key);
  addEventListener('popstate', () => {
    const key: string | undefined = history.state?.pv;
    if (!has(key)) return shut();
    if (!dlg?.open) return void open(null, key!, false);
    /* Back out of the licence form: the photo underneath has not changed. */
    if (shots[i]!.key === key) return;
    i = shots.findIndex((s) => s.key === key);
    show();
  });
  /* Returning to a page that had a photo open, or arriving on a shared link. */
  const wanted = history.state?.pv ?? (linkable ? decodeURIComponent(location.hash.slice(1)) : undefined);
  if (has(wanted)) open(null, wanted, false);
}
