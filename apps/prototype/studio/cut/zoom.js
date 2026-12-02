import { change, studio } from "../store.js";

export function clampZoom(pixelsPerSecond) {
  return Math.max(6, Math.min(120, pixelsPerSecond));
}

function zoomAtPointer(options) {
  const { lanes, event } = options;
  const pointerX = event.clientX - lanes.getBoundingClientRect().left;
  const seconds = (lanes.scrollLeft + pointerX) / studio.pixelsPerSecond;
  const pixelsPerSecond = clampZoom(
    studio.pixelsPerSecond * Math.exp(-event.deltaY * 0.0025),
  );
  change({ pixelsPerSecond });
  const next = document.querySelector("[data-lanes-scroll]");
  if (next instanceof HTMLElement)
    next.scrollLeft = seconds * pixelsPerSecond - pointerX;
}

export function bindWheelZoom(root) {
  root.addEventListener(
    "wheel",
    (event) => {
      if (!(event.target instanceof Element)) return;
      const lanes = event.target.closest("[data-lanes-scroll]");
      if (!(lanes instanceof HTMLElement)) return;
      const isSideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      if (isSideways && !event.ctrlKey) return;
      event.preventDefault();
      zoomAtPointer({ lanes, event });
    },
    { passive: false },
  );
}
