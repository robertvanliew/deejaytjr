import type { AstroGlobal } from 'astro';
import { isSignedIn, sameOrigin } from './auth';
import { ConflictError, getFile, putFile, toJson, versions, type Version } from './store';

/**
 * The pages that edit one settings file: photos, look and homepage layout.
 * Each sends its whole state as JSON in a field called "data". `clean` turns
 * that into something the site can use, whatever was sent, and `refuse` says
 * in plain words why a choice cannot be saved.
 */
export interface Settings<T> {
  value: T;
  problem: string;
  notice: string;
  history: Version[];
}

export async function settingsPage<T>(
  Astro: AstroGlobal,
  o: { path: string; name: string; original: T; clean: (raw: unknown) => T; refuse?: (raw: unknown) => string[] }
): Promise<Response | Settings<T>> {
  if (!isSignedIn(Astro.cookies)) return Astro.redirect('/admin', 303);
  const here = Astro.url.pathname;
  const out: Settings<T> = { value: o.original, problem: '', notice: '', history: [] };

  if (Astro.request.method === 'POST') {
    if (!sameOrigin(Astro.request, Astro.url)) return new Response('Forbidden', { status: 403 });
    const form = await Astro.request.formData();
    const action = String(form.get('action') ?? 'save');
    try {
      let raw: unknown = o.original;
      let message = `reset ${o.name} to the original`;
      if (action === 'restore') {
        const sha = String(form.get('sha') ?? '');
        const old = /^[0-9a-f]{40}$/.test(sha) ? await getFile(o.path, sha) : null;
        if (!old) throw new Error('No such version');
        raw = JSON.parse(old.text);
        message = `bring back earlier ${o.name}`;
      } else if (action === 'save') {
        raw = JSON.parse(String(form.get('data') ?? ''));
        message = `update ${o.name}`;
      }
      const no = o.refuse?.(raw) ?? [];
      if (no.length) out.problem = no.join(' ');
      else {
        const file = await getFile(o.path);
        const text = toJson(o.clean(raw));
        if (file?.text.replaceAll('\r\n', '\n') !== text) await putFile(o.path, text, file?.sha, `Site editor: ${message}`);
        return Astro.redirect(`${here}?saved=1`, 303);
      }
    } catch (e) {
      console.error(e);
      out.problem = e instanceof ConflictError ? 'Someone else saved a change here a moment ago. Load this page again and redo yours.' : 'Saving failed. Nothing was changed; try again in a minute.';
    }
  }

  try {
    const [file, history] = await Promise.all([getFile(o.path), versions(o.path).catch(() => [])]);
    out.value = o.clean(file ? JSON.parse(file.text) : o.original);
    out.history = history;
  } catch (e) {
    console.error(e);
    out.problem ||= 'Could not load the saved settings. Try again in a minute.';
  }
  if (Astro.url.searchParams.has('saved')) out.notice = 'Saved. It will be live on the site in about 2 minutes.';
  return out;
}
