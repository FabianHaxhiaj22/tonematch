"use client";

import { useRef, type PointerEvent } from "react";

/**
 * A range slider jumps to the finger as soon as it is touched, so scrolling past one on a phone
 * would change it. When the browser takes the touch over as a scroll (`pointercancel`), put back
 * the value it had. Needs `touch-action: pan-y` on the slider.
 */
export function useSwipeSafeRange(set: (value: number) => void) {
  const before = useRef<number | null>(null);
  return {
    onPointerDown: (e: PointerEvent<HTMLInputElement>) => {
      before.current = Number(e.currentTarget.value);
    },
    onPointerCancel: () => {
      if (before.current !== null) set(before.current);
      before.current = null;
    },
  };
}
