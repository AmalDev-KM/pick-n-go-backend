import { useEffect, useState } from "react";

/** Whole seconds left until `endsAt` (epoch ms); 0 when it has passed or is null. */
export const useCountdown = (endsAt: number | null): number => {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (endsAt === null) return;

    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current >= endsAt) window.clearInterval(timer);
    };
    // First tick right away (async) so a new deadline never shows a stale value for long.
    const first = window.setTimeout(tick, 0);
    const timer = window.setInterval(tick, 250);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(timer);
    };
  }, [endsAt]);

  return endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1000));
};
