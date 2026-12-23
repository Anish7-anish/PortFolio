import React, { useEffect, useRef } from "react";
import { terms } from "../content";
import { useReducedMotionSetting } from "../ui/motionPreference";
import { emitNearest, onFieldQuery } from "./fieldBus";
import { createPoints, isPhone, layout, MAX_POINTS, PHONE_POINTS, TERM_COUNT } from "./formations";
import "./field.css";

const FOCAL = 900;
const START = 41; // the moment used for the first frame and the still version
const MORPH = 950;
const STAGGER = 170;
const MAX_LINKS = 7;
const MAX_RECTS = 200;
const FONT = '560 14px "Hanken Grotesk", "Segoe UI", system-ui, sans-serif';
// Panels and media hide what is behind them; loose text only needs a quiet background.
const PANELS = ".glass, footer, main form, main canvas, main iframe, main img, main .btn, main button, main input, main textarea";
const termIndex = Object.fromEntries(terms.map((term, i) => [term.id, i]));
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);

/** The field engine: plain canvas, no React state, no allocation inside a frame. */
function createField(canvas, startRoute, startReduced) {
  const ctx = canvas.getContext("2d");
  const points = createPoints();
  const f = (n = MAX_POINTS) => new Float32Array(n);
  const goal = { x: f(), y: f(), z: f(), px: f(), py: f() };
  const from = { x: f(), y: f(), s: f() };
  const now = { x: f(), y: f(), s: f() };
  const draw = { x: f(), y: f() };
  const near = f();
  const hidden = new Uint8Array(TERM_COUNT);

  const hit = f(TERM_COUNT);
  const wanted = new Uint8Array(TERM_COUNT);
  const emitted = new Uint8Array(TERM_COUNT);
  const labelAlpha = f(TERM_COUNT);
  const labelSide = new Uint8Array(TERM_COUNT);
  const labelWidth = f(TERM_COUNT);
  const best = new Int16Array(MAX_LINKS);
  const bestD = f(MAX_LINKS);
  let bestCount = 0;

  const rects = f(MAX_RECTS * 4);
  const rectSolid = new Uint8Array(MAX_RECTS); // 1 when text sits directly on the field
  const rectScrolls = new Uint8Array(MAX_RECTS);
  let rectCount = 0;
  let rectScrollY = 0;
  const placed = f(MAX_LINKS * 2 * 4);
  let placedCount = 0;

  // w, h, pointer and scroll are in design pixels: screen pixels divided by the page scale.
  let w = 0, h = 0, dpr = 1, scale = 1, n = 0, phone = false;
  let route = startRoute, reduced = startReduced;
  let motion = null;
  let alpha = 0, fromAlpha = 0, morphStart = -1, intro = !startReduced;
  let time = START, last = 0, raf = 0, frame = 0, measureAt = 0, timers = [];
  let scrollY = 0, scrollEased = scrollY;
  let pointer = false, pointerX = 0, pointerY = 0, touchUntil = 0;
  let qx = 0, qy = 0, qAlpha = 0, qCover = 0, follow = 30, hasQuery = false;
  let pinned = null; // terms held this frame
  let pin = null; // terms the page asked for
  let pinSoft = false;
  let movedAt = -Infinity;
  const labelled = new Uint8Array(TERM_COUNT);
  let tiltX = 0, tiltY = 0, past = 0;
  let pointColor = "", hitColor = "", labelColor = "", haloColor = "", light = false;
  let sprites = [];

  /* Setup ------------------------------------------------------------- */
  function sprite(color, soft) {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    const g = c.getContext("2d");
    const fill = g.createRadialGradient(32, 32, 0, 32, 32, 31);
    fill.addColorStop(0, `rgba(${color}, 1)`);
    fill.addColorStop(soft, `rgba(${color}, ${soft > 0.7 ? 1 : 0.8})`);
    fill.addColorStop(1, `rgba(${color}, 0)`);
    g.fillStyle = fill;
    g.fillRect(0, 0, 64, 64);
    return c;
  }
  function readColors() {
    const style = getComputedStyle(document.documentElement);
    const read = (name) => style.getPropertyValue(name).trim();
    light = document.documentElement.dataset.theme === "light";
    pointColor = `rgb(${read("--field-point")})`;
    hitColor = `rgb(${read("--field-hit")})`;
    labelColor = `rgb(${read("--field-label")})`;
    haloColor = read("--bg");
    sprites = [sprite(read("--field-point"), 0.8), sprite(read("--field-point"), 0.3), sprite(read("--field-hit"), 0.8)];
  }
  function measureLabels() {
    ctx.font = FONT;
    terms.forEach((term, i) => { labelWidth[i] = ctx.measureText(term.label).width; });
  }
  function addRect(box, el, solid) {
    const r = { left: box.left / scale, top: box.top / scale, right: box.right / scale, bottom: box.bottom / scale, width: box.width, height: box.height };
    if (rectCount >= MAX_RECTS || r.width < 2 || r.height < 2 || r.bottom < -200 || r.top > h + 200) return;
    const o = rectCount * 4;
    rects[o] = r.left; rects[o + 1] = r.top; rects[o + 2] = r.right; rects[o + 3] = r.bottom;
    rectSolid[rectCount] = solid ? 1 : 0;
    rectScrolls[rectCount] = el.closest("main, footer") ? 1 : 0;
    rectCount += 1;
  }
  function measureText() {
    rectCount = 0;
    rectScrollY = window.scrollY / scale;
    document.querySelectorAll(PANELS).forEach((el) => addRect(el.getBoundingClientRect(), el, false));
    const main = document.querySelector("main");
    const range = document.createRange();
    if (!main || !range.getBoundingClientRect) return;
    // Measure the text itself: a heading's box is often far wider than its words.
    const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
    while (rectCount < MAX_RECTS && walker.nextNode()) {
      const el = walker.currentNode.parentElement;
      if (!walker.currentNode.data.trim() || el.closest(".glass, .sr-only")) continue;
      range.selectNodeContents(walker.currentNode);
      addRect(range.getBoundingClientRect(), el, true);
    }
  }
  function overText(l, t, r, b, solidOnly) {
    const shift = scrollY - rectScrollY;
    for (let i = 0; i < rectCount; i += 1) {
      if (solidOnly && !rectSolid[i]) continue;
      const o = i * 4;
      const dy = rectScrolls[i] ? shift : 0;
      if (l < rects[o + 2] && r > rects[o] && t < rects[o + 3] - dy && b > rects[o + 1] - dy) return true;
    }
    return false;
  }
  function arrange() {
    // Home keeps the cloud beside the name, whose section is capped at 58rem in home.css.
    motion = layout(route, points, n, w, route === "/" ? Math.min(h, 928) : h, goal);
  }
  function resize() {
    const cw = canvas.clientWidth, ch = canvas.clientHeight;
    scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
    w = cw / scale; h = ch / scale;
    scrollY = window.scrollY / scale; scrollEased = scrollY;
    // Very large, dense screens draw at a lower density so frames stay cheap.
    dpr = Math.min(window.devicePixelRatio || 1, 2, Math.max(1, Math.sqrt(9e6 / (cw * ch || 1))));
    canvas.width = Math.round(cw * dpr); canvas.height = Math.round(ch * dpr);
    phone = isPhone(w);
    n = phone || h < 500 ? PHONE_POINTS : MAX_POINTS;
    arrange();
    measureText();
  }

  /* Motion ------------------------------------------------------------ */
  function settle(elapsed) {
    const spin = motion.spin * time + scrollEased * motion.scroll + motion.sway * Math.sin(time * 0.17) + tiltX * 0.1;
    const pitch = motion.pitch + motion.sway * 0.35 * Math.sin(time * 0.13 + 1) + tiltY * 0.06;
    const roll = motion.roll * time;
    const cy = Math.cos(spin), sy = Math.sin(spin);
    const cx = Math.cos(pitch), sx = Math.sin(pitch);
    const cr = Math.cos(roll), sr = Math.sin(roll);
    const morphing = elapsed < MORPH + STAGGER;
    for (let i = 0; i < n; i += 1) {
      const ph = points.phase[i];
      let x = goal.x[i], y = goal.y[i], z = goal.z[i];
      if (roll) { const rx = x * cr - y * sr; y = x * sr + y * cr; x = rx; }
      const x1 = x * cy + z * sy;
      let z1 = z * cy - x * sy;
      let y1 = y * cx - z1 * sx;
      z1 = y * sx + z1 * cx;
      if (motion.wave) y1 += motion.wave * (Math.sin(x * 0.0052 + time * 0.42) + 0.7 * Math.sin(z * 0.0085 - time * 0.31 + x * 0.0021));
      y1 += Math.sin(time * 0.5 + ph) * 2.2;
      const s = FOCAL / Math.max(FOCAL + z1, 260);
      let tx = goal.px[i] + (x1 + Math.cos(time * 0.41 + ph) * 2.2) * s;
      let ty = goal.py[i] + y1 * s;
      let ts = s;
      if (morphing) {
        const k = ease(clamp((elapsed - points.rand[i] * STAGGER) / MORPH, 0, 1));
        const dx = tx - from.x[i], dy = ty - from.y[i];
        // Travel on a shallow arc so the cloud turns as it re-forms.
        const arc = Math.sin(k * Math.PI) * 0.12;
        tx = from.x[i] + dx * k - dy * arc;
        ty = from.y[i] + dy * k + dx * arc;
        ts = from.s[i] + (s - from.s[i]) * k;
      }
      now.x[i] = tx; now.y[i] = ty; now.s[i] = ts;
    }
  }
  function applyPull(on) {
    const r2 = 170 * 170;
    for (let i = 0; i < n; i += 1) {
      let x = now.x[i], y = now.y[i];
      near[i] = 0;
      if (on > 0.01) {
        const dx = qx - x, dy = qy - y, d2 = dx * dx + dy * dy;
        if (d2 < r2) {
          const k = (1 - d2 / r2) ** 2 * on;
          near[i] = k;
          if (i >= TERM_COUNT && !reduced) { x += dx * k * 0.16; y += dy * k * 0.16; }
        }
      }
      draw.x[i] = x; draw.y[i] = y;
    }
  }
  function updateHidden() {
    for (let i = reduced ? 0 : frame % 4; i < TERM_COUNT; i += reduced ? 1 : 4) {
      const off = now.x[i] < 0 || now.y[i] < 0 || now.x[i] > w || now.y[i] > h;
      hidden[i] = off || overText(now.x[i] - 20, now.y[i] - 18, now.x[i] + 20, now.y[i] + 18, false) ? 1 : 0;
    }
  }

  /* Retrieval --------------------------------------------------------- */
  function moveQuery(dt) {
    let tx, ty, rate, auto = false;
    if (pinned) {
      // Sit at the centre of the pinned terms that can actually be seen.
      let seen = 0;
      tx = 0; ty = 0;
      for (let i = 0; i < pinned.length; i += 1) {
        const p = pinned[i];
        if (hidden[p]) continue;
        tx += now.x[p]; ty += now.y[p]; seen += 1;
      }
      if (seen) { tx /= seen; ty /= seen; } else { tx = qx; ty = qy; }
      rate = 5;
    } else if (pointer) {
      tx = pointerX; ty = pointerY; rate = 34;
    } else {
      // Idle: wander slowly through whatever the current formation is.
      auto = true;
      const a = time * 0.075;
      const k = Math.floor(a);
      const e = ease(clamp((a - k - 0.45) / 0.55, 0, 1));
      const p0 = (k * 11 + 5) % TERM_COUNT, p1 = ((k + 1) * 11 + 5) % TERM_COUNT;
      tx = now.x[p0] + (now.x[p1] - now.x[p0]) * e + 26;
      ty = now.y[p0] + (now.y[p1] - now.y[p0]) * e + 18;
      rate = 2.2;
    }
    if (reduced || !hasQuery) { qx = tx; qy = ty; hasQuery = true; follow = rate; } else {
      follow += (rate - follow) * (1 - Math.exp(-dt * 5));
      const k = 1 - Math.exp(-dt * follow);
      qx += (tx - qx) * k; qy += (ty - qy) * k;
    }
    return auto;
  }
  function retrieve(auto) {
    bestCount = 0;
    if (pinned) {
      for (let i = 0; i < pinned.length; i += 1) best[bestCount++] = pinned[i];
    } else {
      const home = route === "/";
      const max = phone && past > 0.5 ? 0 : auto || phone ? 3 : home ? 5 : 4;
      const reach = auto ? 260 : phone ? 170 : home ? 270 : 220;
      for (let i = 0; i < TERM_COUNT; i += 1) {
        const x = now.x[i], y = now.y[i];
        if (hidden[i] || x < 0 || y < 0 || x > w || y > h) continue;
        const dx = x - qx, dy = y - qy;
        // What is already retrieved holds on a little, so the set does not flicker.
        const d = Math.sqrt(dx * dx + dy * dy) * (wanted[i] ? 0.88 : 1);
        if (d > reach) continue;
        let slot = bestCount;
        while (slot > 0 && bestD[slot - 1] > d) slot -= 1;
        if (slot >= max) continue;
        for (let j = Math.min(bestCount, max - 1); j > slot; j -= 1) { best[j] = best[j - 1]; bestD[j] = bestD[j - 1]; }
        best[slot] = i; bestD[slot] = d;
        if (bestCount < max) bestCount += 1;
      }
    }
    wanted.fill(0);
    for (let i = 0; i < bestCount; i += 1) wanted[best[i]] = 1;
  }
  /* Tells the page which terms are near a real pointer: only the ones it can see named. */
  function report(auto) {
    const own = !auto && !pinned;
    let changed = false;
    for (let i = 0; i < TERM_COUNT; i += 1) {
      const value = own ? labelled[i] : 0;
      if (value !== emitted[i]) { changed = true; emitted[i] = value; }
    }
    if (changed) emitNearest(own ? Array.from(best.subarray(0, bestCount)).filter((i) => labelled[i]).map((i) => terms[i].id) : []);
  }

  /* Labels ------------------------------------------------------------ */
  function labelX(i, side) {
    const x = draw.x[i], gap = 12 * now.s[i] + 2;
    return side === 0 ? x + gap : side === 1 ? x - gap - labelWidth[i] : x - labelWidth[i] / 2;
  }
  function labelY(i, side) {
    const y = draw.y[i];
    return side === 2 ? y - 21 : side === 3 ? y + 21 : y;
  }
  function fits(i, side) {
    const l = labelX(i, side) - 5, t = labelY(i, side) - 11, r = l + labelWidth[i] + 10, b = t + 22;
    if (l < 8 || t < 8 || r > w - 8 || b > Math.min(h, window.innerHeight / scale) - 8) return false;
    if (pointer && !pinned && l < qx + 20 && r > qx - 20 && t < qy + 20 && b > qy - 20) return false;
    for (let j = 0; j < placedCount; j += 1) {
      const o = j * 4;
      if (l < placed[o + 2] && r > placed[o] && t < placed[o + 3] && b > placed[o + 1]) return false;
    }
    for (let j = 0; j < bestCount; j += 1) {
      const k = best[j];
      if (k !== i && draw.x[k] > l - 16 && draw.x[k] < r + 16 && draw.y[k] > t - 6 && draw.y[k] < b + 6) return false;
    }
    return !overText(l - 10, t - 6, r + 10, b + 6, false);
  }
  function drawLabels(auto, moving, dt) {
    placedCount = 0;
    labelled.fill(0);
    const cap = auto || phone || route !== "/" ? 3 : 5;
    const rise = reduced ? 1 : 1 - Math.exp(-dt * 9);
    const fall = reduced ? 1 : 1 - Math.exp(-dt * 12);
    ctx.font = FONT;
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    ctx.lineWidth = 4;
    ctx.strokeStyle = haloColor;
    ctx.fillStyle = labelColor;
    let shown = 0;
    // Labels already on screen get first call on the space they occupy.
    for (let pass = 0; pass < 2; pass += 1) {
      for (let j = 0; j < bestCount; j += 1) {
        const i = best[j];
        if ((labelAlpha[i] > 0.05) !== (pass === 0)) continue;
        let ok = !moving && !hidden[i] && shown < cap;
        if (ok && !fits(i, labelSide[i])) {
          ok = false;
          if (labelAlpha[i] <= 0.05 || reduced) {
            const first = draw.x[i] >= qx ? 0 : 1;
            for (let c = 0; c < 4 && !ok; c += 1) {
              const side = c === 0 ? first : c === 1 ? 1 - first : c;
              if (fits(i, side)) { labelSide[i] = side; ok = true; }
            }
          }
        }
        if (ok) {
          const o = placedCount * 4;
          placed[o] = labelX(i, labelSide[i]) - 6; placed[o + 1] = labelY(i, labelSide[i]) - 12;
          placed[o + 2] = placed[o] + labelWidth[i] + 12; placed[o + 3] = placed[o + 1] + 24;
          placedCount += 1; shown += 1; labelled[i] = 1;
          labelAlpha[i] += (1 - labelAlpha[i]) * rise;
        } else labelAlpha[i] -= labelAlpha[i] * fall;
      }
    }
    for (let i = 0; i < TERM_COUNT; i += 1) {
      if (!wanted[i]) labelAlpha[i] -= labelAlpha[i] * fall;
      if (labelAlpha[i] < 0.02) continue;
      const x = labelX(i, labelSide[i]), y = labelY(i, labelSide[i]);
      ctx.globalAlpha = labelAlpha[i] * 0.75;
      ctx.strokeText(terms[i].label, x, y);
      ctx.globalAlpha = labelAlpha[i];
      ctx.fillText(terms[i].label, x, y);
    }
  }

  /* Drawing ----------------------------------------------------------- */
  function drawLinks(level, calm) {
    ctx.lineCap = "round";
    // Each retrieved term opens out to the passages that belong to it.
    ctx.strokeStyle = pointColor;
    ctx.lineWidth = 0.8;
    for (let i = TERM_COUNT; i < n; i += 1) {
      const p = points.parent[i];
      if (hit[p] < 0.03) continue;
      const x = draw.x[p], y = draw.y[p], dx = draw.x[i] - x, dy = draw.y[i] - y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 150 || d < 1) continue;
      ctx.globalAlpha = hit[p] * calm * (light ? 0.5 : 0.4) * (1 - d / 150);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + dx * hit[p], y + dy * hit[p]);
      ctx.stroke();
    }
    ctx.strokeStyle = hitColor;
    ctx.lineWidth = 1.15;
    for (let i = 0; i < TERM_COUNT; i += 1) {
      const v = hit[i];
      if (v < 0.02) continue;
      const dx = draw.x[i] - qx, dy = draw.y[i] - qy;
      const d = Math.sqrt(dx * dx + dy * dy);
      const r = 9 * now.s[i];
      if (d < r + 12) continue;
      // Drawn from the query outwards, stopping short of both ends.
      const a = 9 / d, b = a + (1 - a - r / d) * v;
      for (let s = 0; s < 3; s += 1) {
        const t0 = a + ((b - a) * s) / 3, t1 = a + ((b - a) * (s + 1)) / 3;
        ctx.globalAlpha = v * level * (1 - qCover * 0.65) * (0.38 + s * 0.26) * (pinned || phone ? clamp(1.25 - d / (phone ? 170 : 340), 0, 1) : clamp(1.35 - d / 520, 0.3, 1));
        ctx.beginPath();
        ctx.moveTo(qx + dx * t0, qy + dy * t0);
        ctx.lineTo(qx + dx * t1, qy + dy * t1);
        ctx.stroke();
      }
    }
  }
  function drawPoints(calm) {
    const base = light ? 1.12 : 1;
    const lit = 0.35 + 0.65 * calm;
    for (let i = n - 1; i >= 0; i -= 1) {
      const x = draw.x[i], y = draw.y[i];
      if (x < -20 || y < -20 || x > w + 20 || y > h + 20) continue;
      const s = now.s[i], named = i < TERM_COUNT;
      const v = named ? hit[i] : hit[points.parent[i]] * 0.6;
      const depth = clamp((s - 0.72) * 1.5, 0, 1);
      let a = ((named ? 0.58 : 0.34) + depth * 0.46) * base;
      a = Math.min(1, (a + near[i] * 0.4 + v * 0.5) * alpha * calm);
      if (a < 0.01) continue;
      // Points closest to the viewer fall out of focus.
      const soft = !named && s > 1.2;
      const r = points.size[i] * s * (soft ? 2 : 1.25) * (1 + near[i] * 0.25);
      if (!named || v < 0.98) {
        ctx.globalAlpha = (soft ? a * 0.55 : a) * (named ? 1 - v : 1);
        ctx.drawImage(sprites[soft ? 1 : 0], x - r, y - r, r * 2, r * 2);
      }
      if (named) {
        if (v > 0.02) {
          const q = r * (1 + v * 0.3);
          ctx.globalAlpha = v * lit;
          ctx.drawImage(sprites[2], x - q, y - q, q * 2, q * 2);
        }
        ctx.strokeStyle = v > 0.5 ? hitColor : pointColor;
        ctx.lineWidth = 1;
        ctx.globalAlpha = a * (0.32 + v * 0.5) * (v > 0.5 ? lit : 1);
        ctx.beginPath();
        ctx.arc(x, y, (5.6 + v * 2.6) * s, 0, 6.28318);
        ctx.stroke();
      }
    }
  }
  function clearText(strength) {
    // Rub the field out behind loose text, feathered, so nothing runs through words.
    if (strength < 0.01) return;
    const shift = scrollY - rectScrollY;
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillStyle = "#000";
    ctx.globalAlpha = strength * 0.42;
    for (let i = 0; i < rectCount; i += 1) {
      if (!rectSolid[i]) continue;
      const o = i * 4, l = rects[o], t = rects[o + 1] - shift, r = rects[o + 2], b = rects[o + 3] - shift;
      if (b < -20 || t > h + 20) continue;
      for (let pad = 14; pad >= 2; pad -= 3) ctx.fillRect(l - pad, t - pad * 0.7, r - l + pad * 2, b - t + pad * 1.4);
    }
    ctx.globalCompositeOperation = "source-over";
  }
  function drawQuery() {
    // The native cursor marks the query; without one, a small cross does.
    if (qAlpha < 0.02) return;
    ctx.strokeStyle = labelColor;
    ctx.lineWidth = 1.4;
    ctx.globalAlpha = qAlpha * alpha * 0.8;
    ctx.beginPath();
    ctx.moveTo(qx - 5, qy); ctx.lineTo(qx + 5, qy);
    ctx.moveTo(qx, qy - 5); ctx.lineTo(qx, qy + 5);
    ctx.stroke();
  }

  function render(stamp, dt) {
    const elapsed = reduced ? Infinity : stamp - morphStart;
    const moving = elapsed < MORPH + STAGGER;
    if (!moving) intro = false;
    // The field belongs to the first screen; further down it steps back for reading.
    past = clamp((scrollEased / h - 0.3) * 1.7, 0, 1);
    const calm = 1 - (phone ? 0.68 : route === "/" ? 0.45 : 0.2) * past;
    alpha = moving ? fromAlpha + (motion.alpha - fromAlpha) * ease(clamp(elapsed / MORPH, 0, 1)) : motion.alpha;
    settle(elapsed);
    updateHidden();
    const free = pinSoft && pointer && performance.now() - movedAt < 3000
      && !overText(pointerX - 6, pointerY - 6, pointerX + 6, pointerY + 6, false);
    pinned = free ? null : pin;
    const auto = moveQuery(dt);
    retrieve(auto);
    const quick = reduced ? 1 : 1 - Math.exp(-dt * 10), slow = reduced ? 1 : 1 - Math.exp(-dt * 6);
    const quiet = moving && !pinned;
    for (let i = 0; i < TERM_COUNT; i += 1) {
      const target = wanted[i] && !quiet && !hidden[i] ? 1 : 0;
      hit[i] += (target - hit[i]) * (target ? quick : slow);
    }
    const cross = (auto || pinned) && !intro && !(phone && past > 0.5) ? 1 : 0;
    qAlpha += (cross - qAlpha) * (reduced ? 1 : 1 - Math.exp(-dt * 6));
    qCover += ((overText(qx - 2, qy - 2, qx + 2, qy + 2, true) ? 1 : 0) - qCover) * quick;
    applyPull(auto ? 0.5 : 1);
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, w, h);
    drawLinks((route === "/" ? 0.95 : 0.75) * calm, calm);
    drawPoints(calm);
    drawQuery();
    drawLabels(auto, quiet, dt);
    report(auto);
    // A new page's text arrives while the points are still travelling.
    clearText(moving && !intro ? clamp((elapsed - 260) / 420, 0, 1) : 1);
    ctx.globalAlpha = 1;
  }

  /* Scheduling -------------------------------------------------------- */
  function fieldFrame(stamp) {
    raf = 0;
    if (document.hidden) return;
    const dt = last ? Math.min((stamp - last) / 1000, 0.05) : 0.016;
    last = stamp;
    if (reduced) {
      if (stamp > measureAt) { measureText(); measureAt = stamp + 120; }
      render(stamp, 1);
      return;
    }
    frame += 1;
    time += dt;
    if (morphStart < 0) morphStart = stamp;
    if (touchUntil && stamp > touchUntil) { touchUntil = 0; pointer = false; }
    scrollEased += (scrollY - scrollEased) * (1 - Math.exp(-dt * 8));
    const tx = pointer ? (pointerX / w - 0.5) * 2 : 0, ty = pointer ? (pointerY / h - 0.5) * 2 : 0;
    tiltX += (tx - tiltX) * (1 - Math.exp(-dt * 2.5));
    tiltY += (ty - tiltY) * (1 - Math.exp(-dt * 2.5));
    if (stamp > measureAt) { measureText(); measureAt = stamp + 900; }
    render(stamp, dt);
    raf = window.requestAnimationFrame(fieldFrame);
  }
  function wake() {
    if (!raf && !document.hidden) raf = window.requestAnimationFrame(fieldFrame);
  }
  const later = () => {
    // Pages fade out, mount and lay out after the route changes.
    timers.forEach(clearTimeout);
    timers = [60, 260, 700, 1400].map((ms) => setTimeout(() => { measureAt = 0; wake(); }, ms));
  };

  const onMove = (event) => {
    if (event.pointerType === "touch") touchUntil = performance.now() + 3500;
    else touchUntil = 0;
    pointer = true; pointerX = event.clientX / scale; pointerY = event.clientY / scale; movedAt = performance.now();
    wake();
  };
  const onLeave = () => { if (!touchUntil) { pointer = false; wake(); } };
  const onScroll = () => {
    scrollY = window.scrollY / scale;
    if (reduced) scrollEased = scrollY;
    measureAt = Math.min(measureAt, performance.now() + 120);
    wake();
  };
  const onResize = () => { resize(); wake(); };
  const onVisible = () => { last = 0; if (document.hidden) { window.cancelAnimationFrame(raf); raf = 0; } else wake(); };
  const theme = new MutationObserver(() => { readColors(); wake(); });
  const offQuery = onFieldQuery((ids, options) => {
    const next = ids && ids.map((id) => termIndex[id]).filter((i) => i !== undefined).slice(0, MAX_LINKS);
    pin = next && next.length ? next : null;
    pinSoft = Boolean(options && options.soft);
    wake();
  });

  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerdown", onMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onLeave);
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onResize);
  document.addEventListener("visibilitychange", onVisible);
  theme.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

  readColors();
  resize();
  measureLabels();
  // First arrival: points gather from a loose, faint version of the formation.
  for (let i = 0; i < MAX_POINTS; i += 1) {
    from.x[i] = w * 0.6 + (goal.px[i] + goal.x[i] - w * 0.6) * 1.5 + points.gx[i] * 90;
    from.y[i] = h * 0.5 + (goal.py[i] + goal.y[i] - h * 0.5) * 1.5 + points.gy[i] * 90;
    from.s[i] = 0.7;
  }
  let alive = true;
  if (document.fonts) document.fonts.load(FONT).then(() => { if (alive) { measureLabels(); wake(); } }).catch(() => {});
  later();
  wake();

  return {
    setRoute(next) {
      if (next === route) return;
      route = next;
      from.x.set(now.x); from.y.set(now.y); from.s.set(now.s);
      fromAlpha = alpha;
      arrange();
      morphStart = -1;
      later();
      wake();
    },
    setReduced(next) {
      if (next === reduced) return;
      reduced = next;
      last = 0; time = START; tiltX = 0; tiltY = 0; scrollEased = scrollY; measureAt = 0;
      morphStart = -1e6;
      wake();
    },
    destroy() {
      alive = false;
      window.cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      offQuery();
      theme.disconnect();
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("visibilitychange", onVisible);
    },
  };
}

export default function VectorField({ route }) {
  const canvas = useRef(null);
  const field = useRef(null);
  const reduced = useReducedMotionSetting();
  const start = useRef({ route, reduced });
  start.current = { route, reduced };

  useEffect(() => {
    field.current = createField(canvas.current, start.current.route, start.current.reduced);
    return () => { field.current.destroy(); field.current = null; };
  }, []);
  useEffect(() => { if (field.current) field.current.setRoute(route); }, [route]);
  useEffect(() => { if (field.current) field.current.setReduced(reduced); }, [reduced]);

  return (
    <div className="field" aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
