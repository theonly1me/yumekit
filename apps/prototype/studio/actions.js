const handlers = { click: {}, input: {} };

export function onClick(table) {
  Object.assign(handlers.click, table);
}

export function onInput(table) {
  Object.assign(handlers.input, table);
}

function listen(options) {
  const { root, type, attribute, table } = options;
  root.addEventListener(type, (event) => {
    if (!(event.target instanceof Element)) return;
    const target = event.target.closest(`[${attribute}]`);
    if (target === null || !root.contains(target)) return;
    const handler = table[target.getAttribute(attribute) ?? ""];
    if (handler === undefined) return;
    handler({ target, data: target.dataset, event });
  });
}

export function bindActions(root) {
  listen({
    root,
    type: "click",
    attribute: "data-action",
    table: handlers.click,
  });
  listen({
    root,
    type: "input",
    attribute: "data-input",
    table: handlers.input,
  });
  listen({
    root,
    type: "change",
    attribute: "data-change",
    table: handlers.input,
  });
}
