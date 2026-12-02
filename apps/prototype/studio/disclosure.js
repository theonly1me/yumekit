const openState = new Map();

export function openAttribute(options) {
  const { key, openFirst } = options;
  return (openState.get(key) ?? openFirst) ? "open" : "";
}

export function bindDisclosure(root) {
  root.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const summary = event.target.closest("summary");
    const details = summary?.parentElement;
    if (!(details instanceof HTMLDetailsElement)) return;
    const key = details.dataset.disclosure;
    if (key !== undefined) openState.set(key, !details.open);
  });
}
