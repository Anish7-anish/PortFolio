import React, { useEffect, useRef } from "react";
import { useReducedMotionSetting } from "./motionPreference";
import "./ReactiveName.css";

const REST = 380;
const NEAR = 780;
const FAR = 290;
// In design pixels; multiplied by the page scale, see html in base.css.
const LETTER_REACH = 130;
const BLOCK_REACH = 180;
const pageScale = () => parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
const EASE = 0.16;

/**
 * Display name whose letters gain weight near the mouse and thin out away from it.
 * Thinning the far letters keeps each line close to its resting length, and the
 * layout is contained, so nothing outside the block moves.
 */
export default function ReactiveName({ name, lines }) {
  const root = useRef(null);
  const reduce = useReducedMotionSetting();

  useEffect(() => {
    const block = root.current;
    if (reduce || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return undefined;

    const letters = [...block.querySelectorAll(".name-letter")].map((el) => ({ el, weight: REST }));
    let mouse = null;
    let frame = 0;
    let scale = pageScale();
    const onResize = () => { scale = pageScale(); };

    const tick = () => {
      frame = 0;
      let pull = 0;
      if (mouse) {
        const box = block.getBoundingClientRect();
        const dx = Math.max(box.left - mouse.x, 0, mouse.x - box.right);
        const dy = Math.max(box.top - mouse.y, 0, mouse.y - box.bottom);
        const near = Math.max(0, 1 - Math.hypot(dx, dy) / (BLOCK_REACH * scale));
        pull = near * near * (3 - 2 * near);
      }
      // Read every position first, then write, so there is one layout per frame.
      const goals = letters.map(({ el }) => {
        if (!pull) return REST;
        const box = el.getBoundingClientRect();
        const distance = Math.hypot(box.left + box.width / 2 - mouse.x, (box.top + box.height / 2 - mouse.y) * 0.9);
        const hit = Math.exp(-((distance / (LETTER_REACH * scale)) ** 2));
        return REST + pull * (FAR + (NEAR - FAR) * hit - REST);
      });
      let moving = false;
      letters.forEach((letter, index) => {
        const goal = goals[index];
        const settled = Math.abs(goal - letter.weight) < 0.5;
        if (settled) {
          letter.weight = goal;
        } else {
          letter.weight += (goal - letter.weight) * EASE;
          moving = true;
        }
        letter.el.style.fontWeight = goal === REST && settled ? "" : letter.weight.toFixed(0);
      });
      if (moving) frame = requestAnimationFrame(tick);
    };
    const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };
    let engaged = false;
    const onMove = (event) => {
      if (event.pointerType !== "mouse") return;
      const box = block.getBoundingClientRect();
      const inReach =
        event.clientX > box.left - BLOCK_REACH * scale && event.clientX < box.right + BLOCK_REACH * scale &&
        event.clientY > box.top - BLOCK_REACH * scale && event.clientY < box.bottom + BLOCK_REACH * scale;
      if (!inReach && !engaged) return;
      engaged = inReach;
      mouse = inReach ? { x: event.clientX, y: event.clientY } : null;
      wake();
    };
    const rest = () => {
      if (!engaged) return;
      engaged = false;
      mouse = null;
      wake();
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", rest, { passive: true });
    window.addEventListener("resize", onResize);
    document.documentElement.addEventListener("pointerleave", rest);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", rest);
      window.removeEventListener("resize", onResize);
      document.documentElement.removeEventListener("pointerleave", rest);
      letters.forEach(({ el }) => { el.style.fontWeight = ""; });
    };
  }, [reduce, name]);

  return (
    <span ref={root} className="name" role="img" aria-label={name}>
      {(lines || [name]).map((line) => (
        <span className="name-line" aria-hidden="true" key={line}>
          {[...line].map((letter, index) => (
            // Letters repeat and never reorder, so position is the identity.
            // eslint-disable-next-line react/no-array-index-key
            <span className="name-letter" key={index}>{letter === " " ? "\u00a0" : letter}</span>
          ))}
        </span>
      ))}
    </span>
  );
}
