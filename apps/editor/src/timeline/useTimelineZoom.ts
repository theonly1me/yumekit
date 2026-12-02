import { useEffect, useRef, useState, type RefObject } from "react";

const leastZoom = 1;
const mostZoom = 40;

interface Anchor {
  share: number;
  pointer: number;
}

export type ZoomFocus = (range: {
  startShare: number;
  endShare: number;
}) => void;

export function clampZoom(zoom: number): number {
  return Math.min(mostZoom, Math.max(leastZoom, zoom));
}

export function useTimelineZoom(): {
  zoomLevel: number;
  scrollerRef: RefObject<HTMLDivElement | null>;
  focus: ZoomFocus;
  zoomBy: (factor: number) => void;
} {
  const scrollerRef = useRef<HTMLDivElement | null>(null);
  const [view, setView] = useState<{ zoom: number; anchor?: Anchor }>({
    zoom: 1,
  });

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller === null) return;
    const onWheel = (event: WheelEvent) => {
      if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) return;
      event.preventDefault();
      const pointer = event.clientX - scroller.getBoundingClientRect().left;
      const share = (scroller.scrollLeft + pointer) / scroller.scrollWidth;
      setView((current) => ({
        zoom: clampZoom(current.zoom * Math.exp(-event.deltaY * 0.0025)),
        anchor: { share, pointer },
      }));
    };
    scroller.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      scroller.removeEventListener("wheel", onWheel);
    };
  });

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (scroller === null || view.anchor === undefined) return;
    scroller.scrollLeft =
      view.anchor.share * scroller.scrollWidth - view.anchor.pointer;
  }, [view]);

  return {
    zoomLevel: view.zoom,
    scrollerRef,
    zoomBy: (factor) => {
      const scroller = scrollerRef.current;
      const pointer = (scroller?.clientWidth ?? 0) / 2;
      const share =
        scroller === null
          ? 0.5
          : (scroller.scrollLeft + pointer) / scroller.scrollWidth;
      setView((current) => ({
        zoom: clampZoom(current.zoom * factor),
        anchor: { share, pointer },
      }));
    },
    focus: ({ startShare, endShare }) => {
      setView({
        zoom: clampZoom(1 / Math.max(0.01, endShare - startShare)),
        anchor: { share: startShare, pointer: 0 },
      });
    },
  };
}
