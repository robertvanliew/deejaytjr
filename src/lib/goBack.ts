/**
 * Back to where the visitor was.
 *
 * Two places offer it: the Back link at the top of /photos, and a small button
 * on whatever page a photo's note sent them to. Both step through the
 * browser's own history, so the page returns at the same scroll position, and
 * with the same photo open if one was.
 *
 * State lives on the history entry, not in a variable, so it survives a
 * reload and never points somewhere the browser's Back would not go:
 *   d    how many in-page jumps (#section links) lie behind this entry
 *   from the title of the photo whose note led here
 */
const KEY = 'tjr-photo-link';

/** Called by the viewer as a note's link is followed. */
export function leavingPhoto(href: string, title: string) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ to: new URL(href, location.href).href, title }));
  } catch { /* storage blocked: the browser's own Back still works */ }
}

function arrivedFrom(): string | undefined {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? 'null');
    if (!saved) return;
    sessionStorage.removeItem(KEY);
    return saved.to === location.href ? saved.title : undefined;
  } catch { return; }
}

export function goBack() {
  let depth: number = history.state?.d ?? 0;
  let pill: HTMLButtonElement | null = null;

  const mark = () => {
    const from = arrivedFrom();
    if (history.state === null || from) {
      history.replaceState({ ...history.state, d: depth, ...(from ? { from } : {}) }, '');
    }
    const title: string | undefined = history.state?.from;
    if (!title) { pill?.remove(); pill = null; return; }
    if (!pill) {
      pill = document.createElement('button');
      pill.type = 'button';
      pill.className = 'backpill';
      pill.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M20 12H4M10 6l-6 6 6 6"/></svg><span>Back to the photo</span>';
      pill.addEventListener('click', () => history.back());
      document.body.append(pill);
    }
  };
  mark();

  addEventListener('popstate', () => {
    /* A new in-page jump arrives without state; going back to an old entry
       brings its own. */
    depth = history.state === null ? depth + 1 : (history.state.d ?? 0);
    mark();
  });

  const link = document.querySelector<HTMLAnchorElement>('a[data-back]');
  if (!link) return;
  const ref = document.referrer ? new URL(document.referrer) : null;
  const inside = ref?.origin === location.origin && ref.pathname !== location.pathname && history.length > 1;
  if (!inside) return;
  link.querySelector('span')!.textContent = 'Back';
  link.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    history.go(-(depth + 1));
  });
}
