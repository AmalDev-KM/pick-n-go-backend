import { useCallback, useEffect, useRef, useState } from "react";

/** Plays the design's 240 ms "gentle shake" on one named element at a time. */
export const useShake = <T extends string>() => {
  const [shaking, setShaking] = useState<T | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const shake = useCallback((name: T) => {
    window.clearTimeout(timer.current);
    setShaking(null);
    // Next frame, so the animation restarts even if the same element shakes twice.
    requestAnimationFrame(() => setShaking(name));
    timer.current = window.setTimeout(() => setShaking(null), 260);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { shaking, shake };
};
