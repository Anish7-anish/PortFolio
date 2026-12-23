import { clusters, terms } from "../content";

/**
 * Point cloud data and one layout per route.
 * Points 0..terms.length-1 are the named terms; the rest are unnamed passages
 * that belong to a term ("parent") and stay near it in every formation.
 */
export const TERM_COUNT = terms.length;
export const MAX_POINTS = TERM_COUNT + 360;
export const PHONE_POINTS = TERM_COUNT + 150;
export const isPhone = (w) => w < 760;

function mulberry(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createPoints() {
  const random = mulberry(7291);
  const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(6.28318 * random());
  const f = () => new Float32Array(MAX_POINTS);
  const p = { parent: new Uint16Array(MAX_POINTS), cluster: new Uint8Array(MAX_POINTS), along: f(), gx: f(), gy: f(), gz: f(), rand: f(), phase: f(), size: f() };
  const clusterIndex = Object.fromEntries(clusters.map((c, i) => [c.id, i]));
  const seen = clusters.map(() => 0);
  for (let i = 0; i < MAX_POINTS; i += 1) {
    const named = i < TERM_COUNT;
    const parent = named ? i : (i - TERM_COUNT) % TERM_COUNT;
    p.parent[i] = parent;
    p.rand[i] = random();
    p.phase[i] = random() * 6.28318;
    p.gx[i] = normal(); p.gy[i] = normal(); p.gz[i] = normal();
    if (named) {
      const c = clusterIndex[terms[i].cluster];
      p.cluster[i] = c;
      p.along[i] = (seen[c] + 0.5) / clusters[c].terms.length;
      seen[c] += 1;
      p.size[i] = 3.1;
    } else {
      p.cluster[i] = p.cluster[parent];
      p.along[i] = p.along[parent] + normal() * 0.055;
      // Mostly fine grain, with a few heavier passages.
      p.size[i] = 1.15 + random() ** 3 * 1.7;
    }
  }
  return p;
}

/* A cluster is a curved filament, the way topics look in a real embedding projection. */
const lobes = [
  // x, y, z centre, length, heading, bend
  [-0.62, -0.34, 0.25, 0.95, -0.75, 0.9],
  [0.28, -0.64, -0.3, 1.0, 0.22, -0.8],
  [0.82, -0.12, 0.28, 0.95, 1.35, 0.9],
  [0.46, 0.56, -0.12, 1.0, 2.75, 0.8],
  [-0.42, 0.52, 0.3, 0.9, 0.5, 1.0],
  [0.1, 0.02, -0.35, 0.95, -0.35, -1.1],
];
const at = (out, i, x, y, z, px, py) => { out.x[i] = x; out.y[i] = y; out.z[i] = z; out.px[i] = px; out.py[i] = py; };

function cloud(p, n, w, h, out) {
  const phone = isPhone(w);
  const cx = phone ? w * 0.56 : w * 0.715;
  const cy = phone ? h * 0.215 : h * 0.43;
  const sx = phone ? w * 0.46 : Math.min(w * 0.255, h * 0.62);
  const sy = phone ? h * 0.15 : Math.min(h * 0.35, w * 0.32);
  for (let i = 0; i < n; i += 1) {
    const [lx, ly, lz, length, heading, bend] = lobes[p.cluster[i]];
    const u = p.along[i] - 0.5;
    const named = i < TERM_COUNT;
    const angle = heading + bend * u * 2;
    // Tight at the ends of a filament, looser through its middle.
    const spread = named ? 0.035 : (0.03 + 0.055 * Math.max(0, 1 - Math.abs(u) * 1.6)) * (p.rand[i] > 0.86 ? 2.4 : 1);
    const x = lx + Math.cos(angle) * u * length + p.gx[i] * spread;
    const y = ly + Math.sin(angle) * u * length + p.gy[i] * spread;
    const z = lz + Math.sin(u * 5 + p.cluster[i]) * 0.24 + p.gz[i] * spread * 1.6;
    at(out, i, x * sx, y * sy, z * sx, cx, cy);
  }
  return { alpha: 1, sway: 0.3, spin: 0, roll: 0, pitch: 0.08, wave: 0, scroll: 0.0003 };
}

function islands(p, n, w, h, out) {
  const phone = isPhone(w);
  const r = phone ? Math.min(w * 0.13, 54) : Math.min(w * 0.062, h * 0.098);
  const places = [[0.7, 0.2], [0.89, 0.27], [0.735, 0.47], [0.92, 0.55], [0.71, 0.76], [0.885, 0.83]];
  for (let i = 0; i < n; i += 1) {
    const c = p.cluster[i];
    const named = i < TERM_COUNT;
    const a = p.along[i] * 6.28318 + c;
    const shell = named ? 1 : 0.62 + p.gx[i] * 0.2;
    const [ux, uy] = places[c];
    at(out, i,
      Math.cos(a) * r * shell + (named ? 0 : p.gy[i] * r * 0.13),
      Math.sin(a * 2 + c) * r * 0.55 + p.gz[i] * r * (named ? 0.08 : 0.2),
      Math.sin(a) * r * shell + p.gy[i] * r * 0.13,
      w * ux, h * uy);
  }
  return { alpha: phone ? 0.45 : 0.85, sway: 0, spin: 0.1, roll: 0, pitch: 0.35, wave: 0, scroll: 0.0006 };
}

/* Slots keep each topic together in the ordered formations, with its named terms evenly spaced. */
function slots(p, n) {
  const passages = Array.from({ length: n - TERM_COUNT }, (_, i) => i + TERM_COUNT)
    .sort((a, b) => p.cluster[a] - p.cluster[b] || p.rand[a] - p.rand[b]);
  let term = 0, passage = 0;
  return Array.from({ length: n }, (_, s) => {
    const due = term < TERM_COUNT && s >= ((term + 0.5) * n) / TERM_COUNT;
    if (due || passage >= passages.length) { term += 1; return term - 1; }
    passage += 1;
    return passages[passage - 1];
  });
}

function helix(p, n, w, h, out) {
  const phone = isPhone(w);
  const r = phone ? w * 0.2 : Math.max(96, Math.min(w * 0.09, 150));
  const cx = phone ? w * 0.86 : w * 0.855;
  const order = slots(p, n);
  order.forEach((i, s) => {
    const strand = s % 2;
    const u = s / n;
    const named = i < TERM_COUNT;
    const a = u * 6.28318 * 2.15 + strand * 3.14159;
    // Five fine lanes make each strand read as a ribbon.
    const lane = named ? 0 : ((s >> 1) % 5) - 2;
    at(out, i, Math.cos(a + lane * 0.045) * r, (u - 0.5) * h * 1.16 + lane * 8, Math.sin(a + lane * 0.045) * r * 1.25, cx, h * 0.5);
  });
  return { alpha: phone ? 0.5 : 0.85, sway: 0, spin: 0.16, roll: 0, pitch: 0, wave: 0, scroll: 0.0016 };
}

function lattice(p, n, w, h, out) {
  const cols = Math.ceil(Math.sqrt((n * w) / h));
  const rows = Math.ceil(n / cols);
  slots(p, n).forEach((i, s) => {
    const row = s % rows;
    const col = Math.floor(s / rows);
    at(out, i, ((col + 0.25 + (row % 2) * 0.5) / cols - 0.5) * w, ((row + 0.5) / rows - 0.5) * h, 0, w * 0.5, h * 0.5);
  });
  return { alpha: 0.42, sway: 0, spin: 0, roll: 0, pitch: 0, wave: 0, scroll: 0 };
}

function ring(p, n, w, h, out) {
  const phone = isPhone(w);
  const r = phone ? w * 0.4 : Math.min(w * 0.235, h * 0.42);
  slots(p, n).forEach((i, s) => {
    const a = (s / n) * 6.28318;
    const named = i < TERM_COUNT;
    // Dense rim, a falling-off skirt outside it, and an empty calm centre.
    const lens = named ? 1 : 1 + Math.abs(p.gx[i]) * 0.17 - (p.rand[i] < 0.35 ? 0.13 : 0);
    at(out, i, Math.cos(a) * r * lens, Math.sin(a) * r * lens, p.gz[i] * r * (named ? 0.02 : 0.05), phone ? w * 0.6 : w * 0.72, phone ? h * 0.3 : h * 0.52);
  });
  return { alpha: phone ? 0.6 : 0.9, sway: 0, spin: 0, roll: 0.04, pitch: 0.42, wave: 0, scroll: 0 };
}

const byRoute = { "/": cloud, "/about": islands, "/experience": helix, "/resume": lattice, "/contact": ring };

/** Writes local positions and pivots into `out` and returns how the formation moves. */
export function layout(route, points, n, w, h, out) {
  return (byRoute[route] || cloud)(points, n, w, h, out);
}
