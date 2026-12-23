import { useEffect, useState } from "react";

/**
 * Motion follows the system setting until the visitor picks one.
 * <html data-motion="full|reduced"> is the single source of truth: CSS keys off
 * [data-motion="reduced"], components use useReducedMotionSetting().
 */
const root = document.documentElement;
const EVENT = "motionpreference";
export const isReduced = () => root.dataset.motion === "reduced";

export function setMotion(value) {
  root.dataset.motion = value;
  try { localStorage.setItem("motion", value); } catch (error) { /* storage can be blocked */ }
  window.dispatchEvent(new Event(EVENT));
}

export function useReducedMotionSetting() {
  const [reduced, setReduced] = useState(isReduced);
  useEffect(() => {
    const sync = () => setReduced(isReduced());
    window.addEventListener(EVENT, sync);
    return () => window.removeEventListener(EVENT, sync);
  }, []);
  return reduced;
}
