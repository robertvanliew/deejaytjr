import { mountTurnstile } from './turnstile';
import { track } from '@vercel/analytics';

/**
 * Opens the booking form over the page (BookingDialog.astro).
 *
 * Catches every link to /contact or to an #availability section, wherever it
 * is, plus the homepage's booking bar. Whatever the page already knows is
 * filled in: its market, currency and event type, and anything the visitor has
 * typed into the page's own form or the booking bar.
 *
 * Like the photo viewer, an open pop-up is a history entry, so Back closes it.
 */
const EASE = 'cubic-bezier(.23, 1, .32, 1)';
type Fill = Partial<Record<'eventType' | 'eventDate' | 'city', string>>;

export function bookingDialog() {
  const dlg = document.querySelector<HTMLDialogElement>('dialog.bdlg');
  if (!dlg) return;
  const form = dlg.querySelector<HTMLFormElement>('form.bform')!;
  const success = dlg.querySelector<HTMLElement>('.success')!;
  const panel = dlg.querySelector<HTMLElement>('.panel')!;
  const page = document.querySelector<HTMLFormElement>('#booking-form');
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  const control = (f: HTMLFormElement, n: string) => f.elements.namedItem(n) as Control | null;
  let opener: HTMLElement | null = null;

  const isTrigger = (a: HTMLAnchorElement) => {
    if (a.origin !== location.origin || a.closest('dialog')) return false;
    return a.pathname.replace(/\/$/, '') === '/contact' || (a.hash === '#availability' && a.pathname === location.pathname);
  };

  const fill = (given: Fill) => {
    if (page) {
      /* Prices follow the page: USD on American markets, CAD elsewhere. */
      const [mine, theirs] = [control(form, 'budget')!, control(page, 'budget')!];
      if (form.dataset.currency !== page.dataset.currency) {
        mine.innerHTML = theirs.innerHTML;
        mine.labels![0]!.textContent = theirs.labels![0]!.textContent;
        form.dataset.currency = page.dataset.currency;
      }
      for (const n of ['market', 'marketName']) control(form, n)!.value = control(page, n)!.value;
      for (const n of ['name', 'email', 'eventType', 'eventDate', 'city', 'guests', 'budget', 'heard', 'message']) {
        const c = control(form, n)!;
        if (!c.value) c.value = control(page, n)!.value;
      }
    }
    for (const [n, v] of Object.entries(given)) if (v) control(form, n)!.value = v;
  };

  const open = (from: HTMLElement, given: Fill = {}) => {
    if (dlg.open) return;
    opener = from;
    if (!success.hidden) { form.reset(); success.hidden = true; form.hidden = false; }
    fill(given);
    form.dataset.shown = String(Date.now());
    const r = from.getBoundingClientRect();
    document.documentElement.classList.add('booking-open');
    dlg.showModal();
    history.pushState({ ...history.state, booking: true }, '');
    dlg.scrollTop = 0;
    /* Opened against sent is the number that says whether the form loses people. */
    track('booking_open', { page: location.pathname });
    (window as any).gtag?.('event', 'booking_open', { page_path: location.pathname });
    mountTurnstile(form.querySelector<HTMLElement>('[data-turnstile]'));
    /* On a phone, focusing a field throws the keyboard over a form nobody has
       seen yet, so the heading takes focus there instead. */
    const first = matchMedia('(pointer: coarse)').matches ? dlg.querySelector<HTMLElement>('h2')! : control(form, 'name')!;
    first.focus({ preventScroll: true });
    if (reduced()) return;
    /* It comes out of the button that was pressed. */
    const p = panel.getBoundingClientRect();
    panel.style.transformOrigin = `${r.left + r.width / 2 - p.left}px ${r.top + r.height / 2 - p.top}px`;
    panel.animate([{ opacity: 0, transform: 'scale(.72)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE });
    dlg.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200, easing: 'ease-out', pseudoElement: '::backdrop' });
  };

  const shut = () => {
    if (!dlg.open) return;
    dlg.close();
    document.documentElement.classList.remove('booking-open');
    opener?.focus({ preventScroll: true });
  };
  const close = () => (history.state?.booking ? history.back() : shut());

  addEventListener('popstate', () => { if (!history.state?.booking) shut(); });
  /* A reload while it was open leaves the entry behind, with nothing open. */
  if (history.state?.booking) history.replaceState({ ...history.state, booking: undefined }, '');

  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || (e.target as Element).closest('[data-close]')) close();
  });

  document.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((a) => { if (isTrigger(a)) a.setAttribute('aria-haspopup', 'dialog'); });
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button || !isTrigger(a)) return;
    e.preventDefault();
    open(a, { eventType: a.matches('[data-brand-cta]') ? 'brand' : new URL(a.href).searchParams.get('type') ?? '' });
  });

  document.querySelectorAll<HTMLFormElement>('form.ask').forEach((ask) =>
    ask.addEventListener('submit', (e) => {
      e.preventDefault();
      const d = new FormData(ask);
      const v = (n: string) => String(d.get(n) ?? '').trim();
      open(ask.querySelector<HTMLElement>('[type="submit"]')!, { eventType: v('type'), eventDate: v('date'), city: v('city') });
    })
  );
}
