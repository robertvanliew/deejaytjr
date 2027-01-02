/** Shared by the editor pages: keeps the form's JSON current and warns before unsaved work is lost. */
export function editor<T>(state: T) {
  const form = document.querySelector<HTMLFormElement>('form[data-editor]')!;
  const field = form.elements.namedItem('data') as HTMLInputElement;
  const save = form.querySelector<HTMLButtonElement>('[type=submit]')!;
  const status = form.querySelector<HTMLElement>('[data-status]')!;
  const start = JSON.stringify(state);
  let leaving = false;
  const dirty = () => JSON.stringify(state) !== start;
  const changed = () => {
    field.value = JSON.stringify(state);
    save.disabled = !dirty();
    status.textContent = dirty() ? 'Not saved yet.' : '';
  };
  changed();
  document.addEventListener('submit', () => {
    leaving = true;
    setTimeout(() => { save.disabled = true; status.textContent = 'Saving…'; });
  });
  addEventListener('beforeunload', (e) => { if (!leaving && dirty()) e.preventDefault(); });
  return { changed, save, status };
}

export const el = <K extends keyof HTMLElementTagNameMap>(tag: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...kids: (Node | string)[]) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
