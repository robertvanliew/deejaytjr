import { SITE_EMAIL, validate, type LeadPayload } from './form';
import { mountTurnstile, turnstileToken } from './turnstile';
import { firstTouch } from './firstTouch';
import { track } from '@vercel/analytics';

/** Wires every BookingForm.astro on the page: the section's and the pop-up's. */
export function bookingForms() {
  document.querySelectorAll<HTMLFormElement>('form.bform:not([data-bound])').forEach((form) => {
    form.dataset.bound = '1';
    const success = form.parentElement!.querySelector<HTMLElement>('.success')!;
    const formErr = form.querySelector<HTMLParagraphElement>('.formerr')!;
    const inDialog = Boolean(form.closest('dialog'));
    const field = (n: string) => form.elements.namedItem(n) as HTMLInputElement | null;
    /* Localised error text for non-English pages; English comes from the
       shared validator so client and server never disagree on the rules. */
    const localErrors: Record<string, string> = JSON.parse(form.dataset.errors || '{}');
    form.dataset.shown = String(Date.now());
    /* The pop-up mounts its own when it opens. */
    if (!inDialog) mountTurnstile(form.querySelector<HTMLElement>('[data-turnstile]'));

    /* Pre-select the event type. ?type= wins over the page’s own default so a
       campaign link can override the page it lands on. */
    const params = new URLSearchParams(location.search);
    const type = params.get('type') || form.dataset.defaultType;
    const typeSelect = field('eventType') as unknown as HTMLSelectElement | null;
    if (type && typeSelect && [...typeSelect.options].some((o) => o.value === type)) {
      typeSelect.value = type;
    }
    /* The homepage hero asks for the date and city first and hands them over. */
    const dateParam = params.get('date');
    if (dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)) field('eventDate')!.value = dateParam;
    const cityParam = params.get('city')?.trim().slice(0, 120);
    if (cityParam) field('city')!.value = cityParam;

    const showError = (name: string, message: string) => {
      const input = field(name);
      const slot = form.querySelector(`[data-err="${name}"]`);
      if (slot) slot.textContent = message;
      if (input) input.setAttribute('aria-invalid', 'true');
    };

    const clearErrors = () => {
      form.querySelectorAll('.err').forEach((e) => (e.textContent = ''));
      form.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
      formErr.hidden = true;
    };

    /* Re-validate a field once the visitor has fixed it, not on every keystroke
       before they have had a chance to type anything. */
    form.addEventListener(
      'blur',
      (e) => {
        const el = e.target as HTMLElement;
        if (el.hasAttribute('aria-invalid')) {
          const name = (el as HTMLInputElement).name;
          const errors = validate(Object.fromEntries(new FormData(form)) as Record<string, string>);
          if (!errors[name]) {
            el.removeAttribute('aria-invalid');
            const slot = form.querySelector(`[data-err="${name}"]`);
            if (slot) slot.textContent = '';
          }
        }
      },
      true
    );

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      /* Freezes the field rhythm from here on, so clearing an error message
         cannot shift the submit button out from under the pointer. */
      form.setAttribute('data-submitted', '');
      clearErrors();

      const raw = Object.fromEntries(new FormData(form)) as Record<string, string>;
      const errors = validate(raw);

      if (Object.keys(errors).length) {
        for (const [name, message] of Object.entries(errors)) showError(name, localErrors[name] ?? message);
        (form.querySelector('[aria-invalid="true"]') as HTMLElement | null)?.focus();
        return;
      }

      const payload: LeadPayload = {
        ...raw,
        pagePath: location.pathname,
        pageTitle: document.title,
        utmSource: params.get('utm_source') ?? '',
        utmMedium: params.get('utm_medium') ?? '',
        utmCampaign: params.get('utm_campaign') ?? '',
        referrer: document.referrer,
        elapsedMs: Date.now() - Number(form.dataset.shown),
        turnstileToken: turnstileToken(form),
        ...firstTouch(),
      } as LeadPayload;

      const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
      const label = btn.textContent;
      btn.disabled = true;
      btn.textContent = form.dataset.sending || 'Sending…';

      try {
        const res = await fetch('/api/lead', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error(`Request failed: ${res.status}`);

        /* GA4 generate_lead, with event type as a parameter. Section 7, step 4. */
        (window as any).gtag?.('event', 'generate_lead', {
          event_type: payload.eventType,
          page_path: payload.pagePath,
          currency: form.dataset.currency || 'CAD',
        });
        /* Vercel Web Analytics: leads by market (spec, Oct 2026). */
        track('lead', { market: payload.market || 'none', eventType: payload.eventType || '' });

        form.hidden = true;
        success.hidden = false;
        success.focus?.();
        btn.disabled = false;
        btn.textContent = label;
        if (!inDialog) success.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } catch (err) {
        /* Never swallow a lead. If the endpoint is down, hand them the mailto. */
        const subject = encodeURIComponent(
          `Booking request: ${payload.eventType || 'event'}${payload.city ? ` in ${payload.city}` : ''}`
        );
        formErr.innerHTML =
          `${form.dataset.fail || 'Something went wrong sending that. Please email'} ` +
          `<a href="mailto:${SITE_EMAIL}?subject=${subject}">${SITE_EMAIL}</a> ` +
          'and we will pick it up directly.';
        formErr.hidden = false;
        btn.disabled = false;
        btn.textContent = label;
      }
    });
  });
}
