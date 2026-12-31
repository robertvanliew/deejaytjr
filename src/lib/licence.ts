import { SITE_EMAIL, validate, type LeadPayload } from './form';
import { mountTurnstile, turnstileToken } from './turnstile';
import { track } from '@vercel/analytics';

/**
 * Photo licence requests: the pop-up (LicenceDialog.astro) that every link to
 * /photo-licensing opens, and the form in it and on the page itself.
 *
 * ?photo=<key> on the link names the photograph, and its title is filled in.
 * The open pop-up is a history entry, so Back closes it, including on top of
 * the photo viewer, which is still open underneath.
 */
const titleOf = async (key: string) =>
  (await import('../data/photoNotes').catch(() => null))?.NOTES[key as never]?.['title'] as string | undefined;

async function choose(form: HTMLFormElement, key: string | null, title?: string) {
  if (!key) return;
  const set = (n: string, v: string) => { (form.elements.namedItem(n) as HTMLInputElement).value = v; };
  set('photoKey', key);
  const name = title ?? (await titleOf(key));
  if (name) set('photo', name);
}

function wire(form: HTMLFormElement) {
  const formErr = form.querySelector<HTMLElement>('.formerr')!;
  const done = form.parentElement!.querySelector<HTMLElement>('.success')!;
  const messages: Record<string, string> = JSON.parse(form.dataset.errors || '{}');
  const read = () => Object.fromEntries(new FormData(form)) as Record<string, string>;
  const mark = (name: string, text: string) => {
    const el = form.elements.namedItem(name) as HTMLElement | null;
    const slot = form.querySelector(`[data-err="${name}"]`);
    if (slot) slot.textContent = text;
    if (text) el?.setAttribute('aria-invalid', 'true');
    else el?.removeAttribute('aria-invalid');
  };
  form.dataset.shown = String(Date.now());

  form.addEventListener('focusout', (e) => {
    const el = e.target as HTMLInputElement;
    if (el.hasAttribute('aria-invalid') && !validate(read())[el.name]) mark(el.name, '');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    form.setAttribute('data-submitted', '');
    formErr.hidden = true;
    const data = read();
    const errors = validate(data);
    for (const n of ['name', 'email', 'use', 'message']) mark(n, errors[n] ? (messages[n] ?? errors[n]!) : '');
    if (Object.keys(errors).length) {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    const btn = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
    const label = btn.textContent;
    btn.disabled = true;
    btn.textContent = form.dataset.sending!;
    try {
      const res = await fetch('/api/lead', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          pagePath: location.pathname,
          referrer: document.referrer,
          elapsedMs: Date.now() - Number(form.dataset.shown),
          turnstileToken: turnstileToken(form),
        } as LeadPayload),
      });
      if (!res.ok) throw new Error(String(res.status));
      /* Its own event: a licence request is not a booking lead. */
      track('licence_request', { photo: data.photoKey || 'none' });
      (window as any).gtag?.('event', 'licence_request', { photo: data.photoKey || 'none' });
      form.hidden = true;
      done.hidden = false;
      done.focus();
    } catch {
      formErr.innerHTML = `${form.dataset.fail} <a href="mailto:${SITE_EMAIL}?subject=Photo%20licence%20request">${SITE_EMAIL}</a>.`;
      formErr.hidden = false;
    }
    btn.disabled = false;
    btn.textContent = label;
  });
}

export function licence() {
  document.querySelectorAll<HTMLFormElement>('form.lform').forEach(wire);

  const onPage = document.querySelector<HTMLFormElement>('main form.lform');
  if (onPage) {
    mountTurnstile(onPage.querySelector<HTMLElement>('[data-turnstile]'));
    choose(onPage, new URLSearchParams(location.search).get('photo'));
  }

  const dlg = document.querySelector<HTMLDialogElement>('dialog.ldlg');
  if (!dlg) return;
  const form = dlg.querySelector<HTMLFormElement>('form.lform')!;
  const done = dlg.querySelector<HTMLElement>('.success')!;
  let opener: HTMLElement | null = null;

  const open = (from: HTMLElement | null, key: string | null, title?: string) => {
    if (dlg.open) return;
    opener = from;
    if (!done.hidden) { form.reset(); done.hidden = true; form.hidden = false; }
    choose(form, key, title);
    form.dataset.shown = String(Date.now());
    document.documentElement.classList.add('licence-open');
    dlg.showModal();
    history.pushState({ ...history.state, licence: true }, '');
    dlg.scrollTop = 0;
    mountTurnstile(form.querySelector<HTMLElement>('[data-turnstile]'));
    const first = matchMedia('(pointer: coarse)').matches ? dlg.querySelector('h2')! : (form.elements.namedItem('name') as HTMLElement);
    first.focus({ preventScroll: true });
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    dlg.querySelector('.lpanel')!.animate(
      [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }],
      { duration: 320, easing: 'cubic-bezier(.23, 1, .32, 1)' }
    );
  };
  const shut = () => {
    if (!dlg.open) return;
    dlg.close();
    document.documentElement.classList.remove('licence-open');
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  };
  const close = () => (history.state?.licence ? history.back() : shut());

  addEventListener('popstate', () => { if (!history.state?.licence) shut(); });
  if (history.state?.licence) history.replaceState({ ...history.state, licence: undefined }, '');
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || (e.target as Element).closest('[data-close]')) close();
  });

  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest?.<HTMLAnchorElement>('a[href*="/photo-licensing"]');
    if (!a || a.origin !== location.origin || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button) return;
    /* On the page itself the form is already there. */
    if (onPage) return;
    e.preventDefault();
    const back = document.querySelector<HTMLElement>('dialog[open] .pv-licence');
    open(a.closest('.rights') ? back : a, new URL(a.href).searchParams.get('photo'), a.dataset.title);
  });
}
