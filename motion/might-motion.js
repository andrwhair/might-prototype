/* MIGHT motion · rules-based 2D side-view exercise demos
   One ES module. Works in the browser (mount + start) and in Node (pose, solve, validate).

   Scale: ~96 rig units of standing height ≈ 170 cm, so 1 unit ≈ 1.77 cm. y points down. Floor at y = 111. */

import { MOVES, STAND } from "./moves.js?v=15";
export { MOVES, STAND };

export const COLORS = { accent: "#FFE358", ink: "#121014", near: "#6A6371", far: "#3F3A45", accentFar: "#A8922F",
  assist: "#AD9D66", assistFar: "#6E6548",   // 45% Might yellow over the limb grey
  prop: "#3A353E", iron: "#8A8391", plate: "#2B2730", floor: "#2A262E" };
export const FLOOR = 111;

/* ---------- rig ---------- */
// thigh:shin 0.94 from CMU mocap subject 13; hip→shoulder 26 from the MakeHuman rig in opengym3d.
// Neck and head from Drillis & Contini proportions (fractions of height H ≈ 95 units):
// chin 0.052H above the shoulder, crown 0.182H → head centre ≈ 11.2 above the shoulder, head 0.13H tall.
export const L = { shin: 25, thigh: 23.4, torso: 26, upper: 17, fore: 15, foot: 9, neck: 4, head: 7.2 };
// side-view thickness measured from the CC0 Mesh2Motion male model (half-depth, rig units)
// [start radius, end radius, bulge near start, bulge near end]
export const SHAPE = { torso: [6.0, 5.8, -0.6, 1.8], thigh: [5.4, 3.5, 0.8, 0.4], shin: [3.4, 2.3, 1.2, 0], foot: [2.6, 1.5, 0, 0],
  upper: [4.1, 3, 1.1, 0.4], fore: [3.1, 2, 0.8, 0], neck: [3.4, 3.0, 0, 0] };   // neck depth ≈ 0.069H
// head profile traced from the same model: tall egg, flat face, jaw. Centred on J.head.
export const HEAD_PATH = "M0.56 -7.8 C1.37 -7.80 1.91 -7.57 2.49 -7.34 C3.08 -7.11 3.66 -6.74 4.07 -6.44 C4.48 -6.14 4.71 -5.84 4.97 -5.54 C5.23 -5.24 5.46 -4.93 5.65 -4.63 C5.84 -4.33 5.99 -4.03 6.10 -3.73 C6.21 -3.43 6.25 -3.20 6.33 -2.82 C6.41 -2.44 6.50 -1.94 6.55 -1.47 C6.60 -1.00 6.59 -0.45 6.61 0.00 C6.63 0.45 6.68 0.82 6.67 1.24 C6.66 1.66 6.61 2.04 6.55 2.49 C6.49 2.94 6.41 3.48 6.33 3.95 C6.25 4.42 6.21 4.88 6.10 5.31 C5.99 5.74 5.88 6.19 5.65 6.55 C5.43 6.91 5.17 7.22 4.75 7.46 C4.33 7.70 3.72 7.95 3.16 7.97 C2.60 7.99 2.03 7.82 1.41 7.57 C0.79 7.33 0.10 6.92 -0.56 6.50 C-1.22 6.08 -1.93 5.58 -2.54 5.08 C-3.15 4.58 -3.84 3.99 -4.24 3.50 C-4.65 3.01 -4.77 2.60 -4.97 2.15 C-5.17 1.70 -5.29 1.28 -5.42 0.79 C-5.55 0.30 -5.65 -0.30 -5.76 -0.79 C-5.87 -1.28 -6.02 -1.75 -6.10 -2.15 C-6.17 -2.54 -6.23 -2.82 -6.21 -3.16 C-6.19 -3.50 -6.12 -3.86 -5.99 -4.18 C-5.86 -4.50 -5.63 -4.78 -5.42 -5.08 C-5.21 -5.38 -5.05 -5.71 -4.75 -5.99 C-4.45 -6.27 -4.02 -6.56 -3.62 -6.78 C-3.22 -7.00 -3.07 -7.17 -2.37 -7.34 C-1.67 -7.51 -0.25 -7.80 0.56 -7.80Z";
export const PALM = [2.0, 0.85, 0.3, 0];   // open hand from the wrist: heel of the palm, tapering to the fingertips (hand ≈ 0.108H)
export const HEAD_SCALE = 0.79;        // traced profile is 15.8 tall; a head is 0.13H ≈ 12.4
export const HEAD_R = 6.6 * HEAD_SCALE;

// Dempster segment masses (fraction of body mass) and COM position from the proximal joint (Winter 2009)
export const DEMPSTER = { hand: [0.006, 0.506], fore: [0.016, 0.43], upper: [0.028, 0.436], foot: [0.0145, 0.5],
  shin: [0.0465, 0.433], thigh: [0.1, 0.433], trunk: [0.497, 0.5], head: [0.081, 0.8] };
export const BODY_LB = 180;
const HEEL = 3;
const SOLE = 1.6;                     // drawn foot thickness below the heel/toe line
export const RUN_REACH = 14;          // running is dynamic: the foot lands ahead of the COM and pushes off behind it.
                                      // Jogging touchdown is ~0.1–0.2 m from the COM (Novacheck 1998), so allow 14 units (~25 cm)                       // heel sits ~5 cm behind the ankle joint

/* ---------- geometry ---------- */
const D = a => [Math.sin(a * Math.PI / 180), -Math.cos(a * Math.PI / 180)];
const add = (p, a, len, s = 1) => { const [dx, dy] = D(a); return [p[0] + s * dx * len, p[1] + s * dy * len]; };
const ang = (from, to) => Math.atan2(to[0] - from[0], -(to[1] - from[1])) * 180 / Math.PI;
const wrap = (a, lo = -180) => ((a - lo) % 360 + 360) % 360 + lo;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
function segDist(p, a, b) {            // distance from p to segment ab, and where along it (0..1)
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1;
  const t = Math.min(Math.max(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2, 0), 1);
  return [dist(p, [a[0] + dx * t, a[1] + dy * t]), t];
}

/* ---------- forward kinematics ---------- */
export function solve(m, q) {
  const J = {};
  if (m.root === "toe")   { J.toe = q.R; J.ankle = add(J.toe, q.foot, L.foot, -1); }
  if (m.root === "ankle" || m.root === "toe") { J.ankle = J.ankle || q.R; J.knee = add(J.ankle, q.shin, L.shin); J.hip = add(J.knee, q.thigh, L.thigh); J.shoulder = add(J.hip, q.torso, L.torso); }
  if (m.root === "knee")  { J.knee = q.R; J.ankle = add(J.knee, q.shin, L.shin, -1); J.hip = add(J.knee, q.thigh, L.thigh); J.shoulder = add(J.hip, q.torso, L.torso); }
  if (m.root === "hip")   { J.hip = q.R; J.knee = add(J.hip, q.thigh, L.thigh, -1); J.ankle = add(J.knee, q.shin, L.shin, -1); J.shoulder = add(J.hip, q.torso, L.torso); }
  if (m.root === "shoulder") { J.shoulder = q.R; J.hip = add(J.shoulder, q.torso, L.torso, -1); J.knee = add(J.hip, q.thigh, L.thigh, -1); J.ankle = add(J.knee, q.shin, L.shin, -1); }
  J.toe = J.toe || add(J.ankle, q.foot, L.foot);
  J.heel = add(J.ankle, q.foot, HEEL, -1);
  J.elbow = add(J.shoulder, q.upper, L.upper); J.hand = add(J.elbow, q.fore, L.fore);
  J.neck = add(J.shoulder, q.torso + q.head, L.neck); J.head = add(J.neck, q.torso + q.head, L.head);
  if (m.grip === "backbar") {          // hands locked to the bar behind the neck; forearm hangs straight down from it
    J.hand = add(J.shoulder, q.torso - 90, 3);
    J.elbow = add(add(J.hand, q.torso, -L.fore + 1), q.torso + 90, 3);
  }
  if (m.grip === "frontrack") {        // bar on the front delts, elbows high and forward (arms abducted, so foreshortened in side view)
    J.hand = add(add(J.shoulder, q.torso + 90, 6.6), q.torso, 1.5);
    J.elbow = add(add(J.shoulder, q.torso + 90, 14), q.torso, -1);
  }
  if (m.grip === "bench") {            // lying press: bar from over the shoulders (lockout) to mid-chest; forearms stay vertical,
    const up = q.torso + 90;            // elbows flare out to the side, so the upper arm looks short in side view
    const top = add(J.shoulder, 0, L.upper + L.fore - 1);
    const chest = add(add(J.shoulder, q.torso, -6), up, SHAPE.torso[1] + 0.6);
    const p = q._p ?? 0;
    J.hand = [lerp(top[0], chest[0], p), lerp(top[1], chest[1], p)];
    J.elbow = [J.hand[0], J.hand[1] + L.fore];
  }
  if (m.grip === "pushup") {           // hands planted on the floor; forearms stay vertical, elbows flare back and out,
    J.hand = target(m, m.hands[0], J, q);   // so in side view the elbow sits straight above the wrist and the upper arm looks short
    J.elbow = [J.hand[0], J.hand[1] - L.fore];
  }
  if (m.grip === "overhead") {         // hanging from a bar: forearms stay vertical under it, elbows drop straight down
    J.hand = target(m, m.hands[0], J, q);   // (and out to the sides, so the upper arm looks short in side view)
    J.elbow = [J.hand[0], J.hand[1] + L.fore];
  }
  if (m.hands && m.grip !== "pushup" && m.grip !== "overhead") {   // hands driven to a target by two-bone IK
    const A = target(m, m.hands[0], J, q), B = target(m, m.hands[1] ?? m.hands[0], J, q);
    ik(J, [lerp(A[0], B[0], q._p ?? 0), lerp(A[1], B[1], q._p ?? 0)], m.bend || "front");
  }
  if (q.thigh2 !== undefined) { J.knee2 = add(J.hip, q.thigh2, L.thigh, -1); J.ankle2 = add(J.knee2, q.shin2, L.shin, -1); J.toe2 = add(J.ankle2, q.foot2, L.foot); J.heel2 = add(J.ankle2, q.foot2, HEEL, -1); }
  if (q.upper2 !== undefined) { J.elbow2 = add(J.shoulder, q.upper2, L.upper); J.hand2 = add(J.elbow2, q.fore2, L.fore); }   // far arm moves on its own (running)
  J.bar = barPoint(m, q, J);
  return J;
}

/* hand targets: [x, y] in the world · { x: "midfoot", y } · { x: "midfoot", reach, up } · { torso: t, off } on the body · { bar: true } the load anchor */
function target(m, t, J, q) {
  if (Array.isArray(t)) return t;
  if (t.torso !== undefined) return add(add(J.hip, q.torso, L.torso * t.torso), q.torso + 90, t.off || 0);
  if (t.bar) return anchor(m, q, J);
  const x = t.x === "midfoot" ? (J.heel[0] + J.toe[0]) / 2 : t.x;
  if (t.y !== undefined) return [x, t.y];
  const r = t.reach * (L.upper + L.fore), dx = x - J.shoulder[0], dy = Math.sqrt(Math.max(r * r - dx * dx, 0));
  return [x, J.shoulder[1] + (t.up ? -dy : dy)];
}
function ik(J, T, bend) {
  const S = J.shoulder, a = L.upper, b = L.fore;
  const d = Math.min(Math.max(dist(S, T), Math.abs(a - b) + 0.01), a + b - 0.01);
  const base_ = ang(S, T), k = Math.acos((a * a + d * d - b * b) / (2 * a * d)) * 180 / Math.PI;
  const e1 = add(S, base_ + k, a), e2 = add(S, base_ - k, a);
  const pick = { cw: true, ccw: false, front: e1[0] > e2[0], back: e1[0] < e2[0], down: e1[1] > e2[1], up: e1[1] < e2[1] }[bend];   // cw: elbow clockwise of the shoulder→hand line
  J.elbow = pick ? e1 : e2;
  J.hand = add(J.elbow, ang(J.elbow, T), b);
}

function anchor(m, q, J) {
  if (m.bar === "back") return add(J.shoulder, q.torso - 90, 3);
  if (m.bar === "hip") return add(J.hip, q.torso + 90, 6);
  return null;
}
export function barPoint(m, q, J) {
  if (!m.bar) return null;
  return anchor(m, q, J) || J.hand;
}

/* ---------- loads ---------- */
// plate radius in rig units by plate weight (lb): 45 = 45 cm across, 35 ≈ 36 cm, 25 ≈ 28 cm, 10 ≈ 23 cm, 5 ≈ 20 cm
export const PLATE_R = [[45, 12.7], [35, 10.2], [25, 7.9], [10, 6.5], [5, 5.6], [2.5, 4.5]];
export const DEFAULT_LB = { back: 135, hand: 95, hip: 135, db: 25 };
export const loadLb = (m, lb) => lb ?? (DEFAULT_LB[m.bar] || 0);
export function plateR(lb) {           // the biggest plate on each side sets the size you see from the side
  const perSide = (lb - 45) / 2;      // 45 lb Olympic bar
  const hit = PLATE_R.find(([w]) => w <= perSide);
  return hit ? hit[1] : 2.2;          // empty bar: just the sleeve
}
export const dbScale = lb => Math.cbrt(Math.max(lb, 2) / 25);   // head volume tracks weight
// hex dumbbell, side view along its length. 25 lb ≈ 34 cm long, heads 14 cm across × 8 cm thick; handle stays hand-width (13 cm)
export function dbGeom(lb) { const s = dbScale(lb), handle = 7.3, head = 4.6 * s, dia = 8 * s; return { s, handle, head, dia, half: handle / 2 + head }; }
// the handle sits across the palm, so the dumbbell's long axis is perpendicular to the forearm
export const dbAxis = J => ang(J.elbow, J.hand) + 90;
export function loadBottom(m, J, lb) {  // lowest point of the load, for the floor check
  if (!J.bar) return -Infinity;
  if (m.bar === "db") { const g = dbGeom(lb), a = dbAxis(J) * Math.PI / 180; return J.bar[1] + Math.abs(Math.cos(a)) * g.half + Math.abs(Math.sin(a)) * g.dia / 2; }
  if (m.bar === "hip" || m.bar === "back" || m.bar === "hand") return J.bar[1] + plateR(lb);
  return J.bar[1];
}

/* machine roller pad: a point on the limb's face, pushed out by the limb's half-width plus the pad radius */
export function padPoint(m, J) {
  const P = m.pad; if (!P) return null;
  const [a, b] = P.seg === "thigh" ? [J.hip, J.knee] : [J.knee, J.ankle];
  const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1, u = [dx / len, dy / len], n = [-u[1], u[0]];
  const w = SHAPE[P.seg][0] + (SHAPE[P.seg][1] - SHAPE[P.seg][0]) * P.t + P.r;
  return [a[0] + dx * P.t + n[0] * w * P.side, a[1] + dy * P.t + n[1] * w * P.side];
}

/* ---------- pose over time ---------- */
export function pose(m, p) {
  const q = { _p: p };
  for (const k in m.a) q[k] = Array.isArray(m.a[k]) ? m.a[k].map((v, i) => lerp(v, m.b[k][i], p)) : lerp(m.a[k], m.b[k] ?? m.a[k], p);
  if (m.track) {                       // follow the captured curve instead of a straight blend
    const tr = m.track; let i = 0;
    while (i < tr.length - 2 && tr[i + 1].p < p) i++;
    const A = tr[i], B = tr[i + 1], f = Math.min(Math.max((p - A.p) / (B.p - A.p), 0), 1);
    for (const k in A) if (k !== "p") q[k] = lerp(A[k], B[k], f);
  }
  return q;
}

// real lifting tempo: lowering ~2 s, pause, lifting ~1.1 s, pause
const ease = x => (1 - Math.cos(Math.PI * Math.min(Math.max(x, 0), 1))) / 2;
export function phase(m, s) {
  if (m.cycle) return (s % m.cycle) / m.cycle;   // cyclic moves (running) loop without pauses
  const lowerAB = !m.liftAB;
  const ab = lowerAB ? 2.0 : 1.1, ba = lowerAB ? 1.1 : 2.0, hb = .35, ha = .55, T = ab + hb + ba + ha;
  const t = s % T;
  if (t < ab) return ease(t / ab);
  if (t < ab + hb) return 1;
  if (t < ab + hb + ba) return 1 - ease((t - ab - hb) / ba);
  return 0;
}

/* ---------- centre of mass ---------- */
export function com(m, J, lb = 0) {
  const pts = [];
  const seg = (k, prox, dist_) => { const [w, f] = DEMPSTER[k]; pts.push([w, [lerp(prox[0], dist_[0], f), lerp(prox[1], dist_[1], f)]]); };
  const legs = [["knee", "ankle", "toe"], J.knee2 ? ["knee2", "ankle2", "toe2"] : ["knee", "ankle", "toe"]];
  for (const [k, a, t] of legs) { seg("thigh", J.hip, J[k]); seg("shin", J[k], J[a]); seg("foot", J[a], J[t]); }
  for (const [e, h] of [["elbow", "hand"], J.elbow2 ? ["elbow2", "hand2"] : ["elbow", "hand"]]) { seg("upper", J.shoulder, J[e]); seg("fore", J[e], J[h]); pts.push([DEMPSTER.hand[0], J[h]]); }
  seg("trunk", J.hip, J.shoulder); seg("head", J.neck, J.head);
  let W = 0, x = 0, y = 0;
  for (const [w, [px, py]] of pts) { W += w * BODY_LB; x += w * BODY_LB * px; y += w * BODY_LB * py; }
  if (J.bar && lb) { const n = m.bar === "db" ? 2 * lb : lb; W += n; x += n * J.bar[0]; y += n * J.bar[1]; }
  return [x / W, y / W];
}

/* base of support along x, and the target the solver aims for */
export function base(m, J) {
  const s = m.support;
  if (s === "feet") return { lo: J.heel[0], hi: J.toe[0] + SHAPE.foot[1], target: (J.heel[0] + J.toe[0]) / 2 };   // support runs to the tip of the drawn foot
  if (s === "toes") { const lo = J.toe[0] - 3.5; return { lo, hi: J.toe[0] + 0.5, target: J.toe[0] - 1.6 }; }
  if (s === "split") { const xs = [J.heel[0], J.toe[0], J.toe2[0], J.ankle2[0]]; const lo = Math.min(...xs), hi = Math.max(...xs); return { lo, hi, target: (lo + hi) / 2 }; }
  if (s === "plank") { const lo = Math.min(J.toe[0], J.hand[0]), hi = Math.max(J.toe[0], J.hand[0]); return { lo, hi, target: (lo + hi) / 2 }; }
  if (s === "run") {                   // only feet on the floor carry the body; in flight there is no base
    const feet = [["heel", "toe"], ["heel2", "toe2"]].filter(([h, t]) => Math.max(J[h][1], J[t][1]) + SOLE > FLOOR - 0.6);
    if (!feet.length) return null;
    const xs = feet.flatMap(([h, t]) => [J[h][0], J[t][0] + SHAPE.foot[1]]); const lo = Math.min(...xs), hi = Math.max(...xs);
    return { lo, hi, target: (lo + hi) / 2, run: true };
  }
  if (s === "hang") return { lo: J.hand[0] - 3, hi: J.hand[0] + 3, target: J.hand[0] };
  return null;                         // seated / lying: the bench carries the body
}

/* ---------- balance solvers ----------
   Standing: ankle strategy. Tilt shins and thighs by δ until body + load COM sits over
   the target (mid-foot, or the balls of the feet on a calf raise). With m.lean the torso
   tilts too, so knee and hip angles are kept. Bisection, |δ| ≤ 20°.
   Hanging / dips: the shoulders slide until the COM is plumb with the hands (arms re-solve by IK). */
export const SOLVE_LIMIT = 20;
function bisect(err, lim) {
  let lo = -lim, hi = lim, flo = err(lo), fhi = err(hi);
  if (flo * fhi > 0) return Math.abs(flo) < Math.abs(fhi) ? lo : hi;
  for (let i = 0; i < 28; i++) { const mid = (lo + hi) / 2, f = err(mid); if ((f > 0) === (flo > 0)) { lo = mid; flo = f; } else hi = mid; }
  return (lo + hi) / 2;
}
const LEG_KEYS = ["shin", "thigh"], BODY_KEYS = ["shin", "thigh", "torso", "foot", "thigh2", "shin2", "foot2"];
const tilt = (q, keys, d) => { const r = { ...q }; for (const k of keys) if (r[k] !== undefined) r[k] += d; return r; };
export function balance(m, q, lb) {
  if (m.balance === false) return q;
  if (m.support === "feet" || m.support === "toes") {
    const keys = m.lean ? ["shin", "thigh", "torso"] : LEG_KEYS;
    // people stay balanced anywhere over the middle of the foot, so only correct when the COM leaves the middle 70% of it;
    // moves with a strict bar path (squats, hinges, presses) still aim for mid-foot
    const J0 = solve(m, q), B0 = base(m, J0), c0 = com(m, J0, lb)[0];
    let aim = B0.target;
    if (!m.barPath) {
      const band = (B0.hi - B0.lo) * 0.15, lo = B0.lo + band, hi = B0.hi - band;
      if (c0 >= lo && c0 <= hi) return { ...q, _delta: 0 };
      aim = c0 < lo ? lo : hi;
    }
    const err = d => { const r = tilt(q, keys, d), J = solve(m, r); return com(m, J, lb)[0] - (aim - B0.target + base(m, J).target); };
    const d = bisect(err, SOLVE_LIMIT);
    return { ...tilt(q, keys, d), _delta: d };
  }
  if (m.support === "plank" && q.sh !== undefined) {   // mocap gives knee, hip, ankle and shoulder height (in arm lengths); tilt the body about the toes to match
    const body = phi => { const r = { ...q, shin: phi, thigh: phi - q.knee, foot: phi + 105 + q.ankle }; r.torso = r.thigh + q.hip; return r; };
    const handY = target(m, m.hands[0], solve(m, q), q)[1], want = handY - q.sh * (L.upper + L.fore - 0.5);
    const phi = bisect(f => solve(m, body(90 + f)).shoulder[1] - want, 40);
    return body(90 + phi);
  }
  if (m.support === "run") {           // drop the body until the lower foot meets the floor, then lift it by the captured flight height
    const J = solve(m, q), low = Math.max(J.heel[1], J.toe[1], J.heel2[1], J.toe2[1]) + SOLE;
    return { ...q, R: [q.R[0], q.R[1] + FLOOR - low - (q.air || 0)] };
  }
  if ((m.support === "hang") && m.hands) {   // shoulders slide over / under the grip; the arms re-solve by IK
    const G = target(m, m.hands[0], solve(m, q), q);
    const shift = dx => ({ ...q, R: [q.R[0] + dx, q.R[1]] });
    const dx = bisect(dx => com(m, solve(m, shift(dx)), lb)[0] - G[0], 15);
    return { ...shift(dx), _delta: dx };
  }
  return q;
}

/* a barbell held in the hands can't pass through the body: swing the arms (elbow angle kept) the least amount that clears it */
const BODY_SEGS = J => [["thigh", J.hip, J.knee], ["shin", J.knee, J.ankle], ["torso", J.hip, J.shoulder]];
function barClear(J) {
  let c = Infinity;
  for (const [s, a, b] of BODY_SEGS(J)) c = Math.min(c, clearance(J.bar, a, b, s));
  return Math.min(c, dist(J.bar, J.head) - HEAD_R);
}
export function clearBody(m, q) {
  if (m.bar !== "hand" || m.hands || m.grip) return q;
  if (barClear(solve(m, q)) >= -0.6) return q;
  for (let d = 0.5; d <= 60; d += 0.5) for (const s of [-1, 1]) {
    const r = { ...q, upper: q.upper + s * d, fore: q.fore + s * d };
    if (barClear(solve(m, r)) >= -0.6) return r;
  }
  return q;
}

/* frame = solved, balanced pose + joints at progress p */
export function frame(m, p, lb) {
  lb = loadLb(m, lb);
  let q = clearBody(m, pose(m, p));
  q = clearBody(m, balance(m, q, lb));
  return { q, J: solve(m, q), lb };
}

/* ---------- joint angles (from joint positions, so grip rules are covered) ---------- */
export const RANGES = {               // degrees: flexion positive. Ankle: plantarflexion positive.
  knee: [-5, 155], hip: [-30, 150], ankle: [-45, 70],   // ankle 70: passive end range, split-squat rear foot laces-down
  shoulder: [-65, 185], elbow: [-5, 155], neck: [-45, 45] };
export function joints(J, q, outOfPlane) {
  const out = {
    knee: wrap(ang(J.ankle, J.knee) - ang(J.knee, J.hip)),
    hip: wrap(ang(J.hip, J.shoulder) - ang(J.knee, J.hip)),
    ankle: wrap(ang(J.ankle, J.toe) - ang(J.ankle, J.knee) - 105),
    shoulder: wrap(180 - (ang(J.shoulder, J.elbow) - ang(J.hip, J.shoulder)), -90),
    elbow: wrap(ang(J.shoulder, J.elbow) - ang(J.elbow, J.hand)),
    neck: q.head,
  };
  if (outOfPlane) { delete out.shoulder; delete out.elbow; }
  if (J.elbow2) {
    out.shoulder2 = wrap(180 - (ang(J.shoulder, J.elbow2) - ang(J.hip, J.shoulder)), -90);
    out.elbow2 = wrap(ang(J.shoulder, J.elbow2) - ang(J.elbow2, J.hand2));
  }   // abducted arms: the side view foreshortens them
  if (J.knee2) {
    out.knee2 = wrap(ang(J.ankle2, J.knee2) - ang(J.knee2, J.hip));
    out.hip2 = wrap(ang(J.hip, J.shoulder) - ang(J.knee2, J.hip));
    out.ankle2 = wrap(ang(J.ankle2, J.toe2) - ang(J.ankle2, J.knee2) - 105);
  }
  return out;
}

/* ---------- validators ---------- */
const radiusAt = (shape, t) => lerp(SHAPE[shape][0], SHAPE[shape][1], t);
function clearance(p, a, b, shape) { const [d, t] = segDist(p, a, b); return d - radiusAt(shape, t); }
function propDist(m, p) { return Math.min(...(m.props || []).map(([x1, y1, x2, y2]) => segDist(p, [x1, y1], [x2, y2])[0])); }

export function check(m, p, lb) {
  const f = frame(m, p, lb), { q, J } = f; lb = f.lb;
  const res = {};
  const put = (k, ok, detail) => { res[k] = { ok, detail }; };

  // 1 · balance
  const B = base(m, J);
  if (B) {
    const c = com(m, J, lb)[0], tol = B.run ? RUN_REACH : 0.3;
    put("balance", c >= B.lo - tol && c <= B.hi + tol, `COM x ${c.toFixed(1)} in [${B.lo.toFixed(1)}, ${B.hi.toFixed(1)}]` + (q._delta ? ` (solver ${q._delta.toFixed(1)}${m.support === "hang" ? "" : "°"})` : ""));
    if (m.support !== "hang" && q._delta !== undefined && Math.abs(q._delta) >= SOLVE_LIMIT - 0.01) put("balance", false, `solver hit its ${SOLVE_LIMIT}° limit`);
  }

  // 2 · joint ranges
  const ja = joints(J, q, !!m.grip), bad = [];
  for (const [k, v] of Object.entries(ja)) { const [lo, hi] = RANGES[k.replace("2", "")]; if (v < lo - 0.5 || v > hi + 0.5) bad.push(`${k} ${v.toFixed(0)}° outside [${lo}, ${hi}]`); }
  put("joints", !bad.length, bad.join("; ") || Object.entries(ja).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(" "));

  // 3 · implement contact
  const contact = [];
  if (m.bar === "back" || m.bar === "hip") { const d = dist(J.hand, J.bar); if (d > 4) contact.push(`hands ${d.toFixed(1)} from the bar`); }
  if (m.bar && m.bar !== "db") {
    const lowest = loadBottom(m, J, lb);
    if (lowest > FLOOR + 0.3) contact.push(`plates ${(lowest - FLOOR).toFixed(1)} below the floor`);
    if (m.bar === "hand") {            // a barbell can't pass through the body
      const segs = [["thigh", J.hip, J.knee], ["shin", J.knee, J.ankle], ["torso", J.hip, J.shoulder]];
      for (const [s, a, b] of segs) { const c = clearance(J.bar, a, b, s); if (c < -1.2) contact.push(`bar ${(-c).toFixed(1)} inside the ${s}`); }
      const h = dist(J.bar, J.head) - HEAD_R; if (h < -1.2) contact.push(`bar ${(-h).toFixed(1)} inside the head`);
    }
    if (m.nearLegs && J.bar[1] > J.hip[1]) {
      const c = Math.min(clearance(J.bar, J.hip, J.knee, "thigh"), clearance(J.bar, J.knee, J.ankle, "shin"));
      if (c > 4) contact.push(`bar ${c.toFixed(1)} off the legs`);
    }
    if (m.barPath === "midfoot") { const mf = (J.heel[0] + J.toe[0]) / 2, dx = J.bar[0] - mf; if (Math.abs(dx) > 4) contact.push(`bar ${dx.toFixed(1)} off mid-foot`); }
    if (m.barPath === "foot" && (J.bar[0] < J.heel[0] - 0.5 || J.bar[0] > J.toe[0] + 0.5)) contact.push(`bar ${J.bar[0].toFixed(1)} outside the foot`);
  }
  if (m.bar === "db") { const lowest = loadBottom(m, J, lb); if (lowest > FLOOR + 0.3) contact.push(`dumbbell ${(lowest - FLOOR).toFixed(1)} below the floor`); }
  if (m.hold) { const d = propDist(m, J.hand); if (d > 3) contact.push(`hands ${d.toFixed(1)} off the bar`); }
  if (m.hold && m.props) {             // the head never passes through a bar
    const h = propDist(m, J.head) - HEAD_R; if (h < -0.8) contact.push(`head ${(-h).toFixed(1)} inside the bar`);
  }
  if (m.chinOver && p === 1) {         // top of a pull-up: chin clears the bar
    const chin = add(J.head, q.torso + q.head + 180, 5.5 * HEAD_SCALE), barY = m.props[0][1];
    if (chin[1] > barY) contact.push(`chin ${(chin[1] - barY).toFixed(1)} below the bar at the top`);
  }
  if (m.pad) { const c = padPoint(m, J); if (c[1] + m.pad.r > FLOOR + 0.3) contact.push(`pad ${(c[1] + m.pad.r - FLOOR).toFixed(1)} below the floor`); }
  if (m.support === "plank") { const d = Math.abs(J.hand[1] + 2.5 - FLOOR); if (d > 1.5) contact.push(`hands ${d.toFixed(1)} off the floor`); }
  if (!m.noGround) {                   // nothing sinks into the floor
    for (const k of ["toe", "heel", "toe2", "heel2", "hand", "hand2", "head", "knee", "knee2", "hip"]) if (J[k] && J[k][1] > FLOOR + 0.5) contact.push(`${k} ${(J[k][1] - FLOOR).toFixed(1)} below the floor`);
  }
  if (m.support === "feet" || m.support === "split") {   // planted foot stays flat on the floor
    const sole = Math.max(J.heel[1], J.toe[1]); if (Math.abs(sole + 1.6 - FLOOR) > 2.2) contact.push(`foot ${(FLOOR - sole - 1.6).toFixed(1)} off the floor`);
  }
  if (m.support === "run") {
    const low = Math.max(J.heel[1], J.toe[1], J.heel2[1], J.toe2[1]) + SOLE, gap = FLOOR - low;
    if (gap < -0.3) contact.push(`foot ${(-gap).toFixed(1)} below the floor`);
    if (gap > (q.air || 0) + 0.3) contact.push(`both feet ${gap.toFixed(1)} off the floor, more than the captured flight`);
    if (gap > 8) contact.push(`flight ${gap.toFixed(1)} too high for a jog`);
  }
  put("contact", !contact.length, contact.join("; ") || "ok");
  return { p, q, J, res, ok: Object.values(res).every(r => r.ok) };
}

export function validate(id, { frames = 11, lb } = {}) {
  const m = MOVES[id];
  const out = [];
  for (let i = 0; i < frames; i++) out.push(check(m, i / (frames - 1), lb));
  return { id, name: m.name, frames: out, ok: out.every(f => f.ok) };
}

/* ---------- anatomy style: side-view muscles drawn in each limb's own frame ----------
   Points are [t, f]: t = 0..1 along the segment as drawn (P → Q), f = -1..1 across it as a share of the
   limb's half-width, positive = the body's front. Groups match the body map (MuscleMap, MIT). */
export const ANATOMY_COLORS = { body: "#2B2F36", muscle: "#3A3F47", line: "#0D0B0F", bodyFar: "#22252B", muscleFar: "#2E3238" };
const FRONT = { torso: 1, neck: 1, thigh: -1, shin: -1, upper: -1, fore: -1, foot: 1 };   // which side of n is the front, per drawn direction
export const ATLAS = {
  torso: [
    { g: "back",   pts: [[0.15,-0.35],[0.17,-0.97],[0.48,-1.02],[0.52,-0.4]] },                                   // lower back
    { g: "back",   pts: [[0.5,-0.3],[0.52,-0.98],[0.8,-1.06],[0.95,-0.7],[0.93,-0.25],[0.72,-0.15]] },           // lats
    { g: "back",   pts: [[0.9,-0.15],[0.96,-0.9],[1.1,-0.6],[1.08,-0.1]] },                                       // traps
    { g: "core",   pts: [[0.1,0.0],[0.12,0.4],[0.4,0.42],[0.6,0.46],[0.62,0.1],[0.45,-0.2],[0.2,-0.25]] },        // obliques
    { g: "core",   pts: [[0.12,0.45],[0.12,0.98],[0.4,1.02],[0.63,1.0],[0.63,0.5],[0.38,0.42]], lines: [[0.27,0.5,0.98],[0.4,0.47,1.0],[0.52,0.48,1.0]] },  // abs
    { g: "chest",  pts: [[0.6,0.45],[0.62,1.05],[0.78,1.15],[0.93,0.95],[0.97,0.45],[0.85,0.25]] },               // pecs
    { g: "glutes", pts: [[-0.12,-0.3],[-0.06,-1.0],[0.14,-1.18],[0.32,-0.88],[0.3,-0.35],[0.1,-0.2]] },           // glute max
  ],
  thigh: [
    { g: "hamstrings", pts: [[0.12,-0.1],[0.4,-0.1],[0.75,-0.1],[0.93,-0.4],[0.82,-0.95],[0.5,-1.0],[0.2,-0.9]] },
    { g: "quads",  pts: [[0.08,0.1],[0.25,0.95],[0.55,1.02],[0.85,0.85],[0.97,0.35],[0.8,0.05],[0.45,-0.05],[0.2,-0.05]] },
    { g: "quads",  pts: [[0.7,0.5],[0.85,0.92],[0.96,0.62],[0.88,0.28]] },                                        // teardrop (VMO)
  ],
  shin: [
    { g: "calves", pts: [[0.05,-0.2],[0.2,-1.05],[0.45,-1.02],[0.62,-0.5],[0.5,-0.1],[0.25,0.0]] },
    { g: "shin",   pts: [[0.1,0.35],[0.15,0.95],[0.6,0.9],[0.85,0.6],[0.7,0.3],[0.35,0.2]] },
  ],
  upper: [
    { g: "triceps",   pts: [[0.3,-0.05],[0.32,-0.95],[0.6,-1.05],[0.92,-0.7],[0.92,-0.1],[0.6,0.0]] },
    { g: "biceps",    pts: [[0.3,0.05],[0.35,0.95],[0.65,1.05],[0.9,0.6],[0.9,0.1],[0.6,0.0]] },
    { g: "shoulders", pts: [[-0.15,0],[-0.05,0.95],[0.25,1.08],[0.4,0.3],[0.4,-0.3],[0.25,-1.08],[-0.05,-0.95]] },   // deltoid cap
  ],
  fore: [
    { g: "forearm", pts: [[0.05,0.1],[0.1,0.95],[0.45,0.9],[0.75,0.4],[0.5,0.0]] },
    { g: "forearm", pts: [[0.05,-0.1],[0.1,-0.95],[0.5,-0.85],[0.75,-0.3],[0.45,0.0]] },
  ],
};
// half-width of a limb at t, following the same bezier as its outline (rounded caps past the ends)
function halfWidth([r1, r2, b1, b2], t, len) {
  if (t < 0) { const d = -t * len; return r1 * Math.sqrt(Math.max(0, 1 - (d / r1) ** 2)); }
  if (t > 1) { const d = (t - 1) * len; return r2 * Math.sqrt(Math.max(0, 1 - (d / r2) ** 2)); }
  const u = 1 - t; return u * u * u * r1 + 3 * u * u * t * (r1 + b1) + 3 * u * t * t * (r2 + b2) + t * t * t * r2;
}
function closedSmooth(P) {             // Catmull-Rom through the points, as cubic beziers
  const n = P.length, f = p => p[0].toFixed(2) + " " + p[1].toFixed(2);
  let d = "M" + f(P[0]);
  for (let i = 0; i < n; i++) {
    const p0 = P[(i - 1 + n) % n], p1 = P[i], p2 = P[(i + 1) % n], p3 = P[(i + 2) % n];
    d += ` C${f([p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6])} ${f([p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6])} ${f(p2)}`;
  }
  return d + "Z";
}
function muscleGeometry(shape, P, Q, pts) {
  const dx = Q[0] - P[0], dy = Q[1] - P[1], len = Math.hypot(dx, dy) || 1, u = [dx / len, dy / len], n = [-u[1], u[0]], fs = FRONT[shape] || 1;
  const at = ([t, f]) => { const w = halfWidth(SHAPE[shape], t, len) * f * fs; return [P[0] + u[0] * t * len + n[0] * w, P[1] + u[1] * t * len + n[1] * w]; };
  return { at, d: closedSmooth(pts.map(at)) };
}
// working muscle groups for a move: explicit `muscles`, else derived from the older segment tags
export function workingGroups(m) {
  if (m.muscles) return new Set(m.muscles);
  const map = { thigh: ["quads"], glute: ["glutes"], shin: ["calves"], torso: ["core"], upper: ["chest", "back", "shoulders"], fore: ["biceps", "triceps"] };
  return new Set((m.work || []).flatMap(w => map[w] || []));
}

/* ---------- muscle regions for the simple figure ----------
   A region is a band of a limb that follows its outline: t along the segment (as drawn), f across it
   (-1..1, positive = the body's front). Tags in a move's work/assist light just that band. */
export const REGIONS = {
  torso: { chest: { t: [0.56, 1.03], f: [0.04, 0.99] }, core: { t: [0.06, 0.58], f: [0.04, 0.99] },
           back: { t: [0.3, 1.03], f: [-0.99, -0.04] }, lowerback: { t: [0.0, 0.32], f: [-0.99, -0.04] } },
  upper: { delts: { t: [-0.1, 0.3], f: [-0.99, 0.99] }, biceps: { t: [0.26, 0.97], f: [0.03, 0.99] }, triceps: { t: [0.26, 0.97], f: [-0.99, -0.03] } },
};
export const REGION_OF = Object.fromEntries(Object.entries(REGIONS).flatMap(([seg, r]) => Object.keys(r).map(k => [k, seg])));
function regionPts({ t: [t0, t1], f: [f0, f1] }) {
  const n = 7, a = [], b = [];
  for (let i = 0; i < n; i++) { const t = t0 + (t1 - t0) * i / (n - 1); a.push([t, f1]); b.unshift([t, f0]); }
  return a.concat(b);
}

/* ---------- rendering (browser) ---------- */
const NS = "http://www.w3.org/2000/svg";
function limbPath(P, Q, [r1, r2, b1, b2]) {   // closed outline of a tapered capsule from P to Q with soft muscle bulges
  const dx = Q[0] - P[0], dy = Q[1] - P[1], len = Math.hypot(dx, dy) || 1;
  const u = [dx / len, dy / len], n = [-u[1], u[0]], k = 1.33;
  const at = (b, along, side) => [b[0] + u[0] * along + n[0] * side, b[1] + u[1] * along + n[1] * side];
  const f = p => p[0].toFixed(2) + " " + p[1].toFixed(2);
  const a1 = at(P, 0, r1), a2 = at(Q, 0, r2), c1 = at(Q, 0, -r2), c2 = at(P, 0, -r1);
  return `M${f(a1)} C${f(at(P, len / 3, r1 + b1))} ${f(at(P, 2 * len / 3, r2 + b2))} ${f(a2)}`
       + ` C${f(at(Q, r2 * k, r2))} ${f(at(Q, r2 * k, -r2))} ${f(c1)}`
       + ` C${f(at(P, 2 * len / 3, -r2 - b2))} ${f(at(P, len / 3, -r1 - b1))} ${f(c2)}`
       + ` C${f(at(P, -r1 * k, -r1))} ${f(at(P, -r1 * k, r1))} ${f(a1)}Z`;
}
function mk(svg, tag, attrs) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  svg.appendChild(e); return e;
}

const live = new Set();
/* mount(svg, id, { lb, colors }) → handle. Call start() once to run every mounted demo. */
export function mount(svg, id, opts = {}) {
  const m = MOVES[id], C = { ...COLORS, ...(opts.colors || {}) }, lb = loadLb(m, opts.lb);
  svg.innerHTML = "";
  svg.setAttribute("viewBox", m.view || "-4 -12 108 126");   // hanging moves are taller: they zoom out, same aspect
  const shadow = m.noGround ? null : mk(svg, "ellipse", { ry: 2.4, rx: 20, fill: "#000", opacity: .28 });
  if (!m.noGround) mk(svg, "line", { x1: -2, y1: FLOOR, x2: 102, y2: FLOOR, stroke: C.floor, "stroke-width": 1.5 });
  const marks = m.speed ? Array.from({ length: 8 }, () => mk(svg, "line", { y1: FLOOR + 2.4, y2: FLOOR + 2.4, stroke: C.floor, "stroke-width": 1.2, "stroke-linecap": "round" })) : null;
  (m.props || []).forEach(([x1, y1, x2, y2]) => mk(svg, "line", { x1, y1, x2, y2, stroke: C.prop, "stroke-width": 5, "stroke-linecap": "round" }));
  const solid = { fill: C.plate, stroke: C.iron, "stroke-width": 1, "vector-effect": "non-scaling-stroke" };
  for (const k of m.kit || []) {       // static machine frame
    if (k.line) { const [x1, y1, x2, y2] = k.line; mk(svg, "line", { x1, y1, x2, y2, stroke: C.prop, "stroke-width": k.w || 3, "stroke-linecap": "round" }); }
    if (k.rect) { const [x, y, width, height] = k.rect; mk(svg, "rect", { x, y, width, height, rx: k.r || 0, ...solid }); }
    if (k.circle) { const [cx, cy, r] = k.circle; mk(svg, "circle", { cx, cy, r, ...solid }); }
  }
  let stack = null;
  if (m.stack) {                       // weight stack: plates in a block, a cable from its top over to the pulley
    const S = m.stack, g = mk(svg, "g", {});
    const run = mk(svg, "polyline", { fill: "none", stroke: C.iron, "stroke-width": 0.8 });
    svg.appendChild(g);
    const r = document.createElementNS(NS, "rect");
    for (const [k, v] of Object.entries({ x: S.x, y: S.y, width: S.w, height: S.h, rx: 0.8, ...solid })) r.setAttribute(k, v); g.appendChild(r);
    for (let y = S.y + 3; y < S.y + S.h - 1; y += 3) { const l = document.createElementNS(NS, "line"); for (const [k, v] of Object.entries({ x1: S.x, x2: S.x + S.w, y1: y, y2: y, stroke: C.iron, "stroke-width": 0.5 })) l.setAttribute(k, v); g.appendChild(l); }
    mk(svg, "circle", { cx: m.cable[0], cy: m.cable[1], r: 2.2, ...solid });   // pulley
    const J0 = frame(m, 0, 0).J;
    stack = { g, run, len0: dist(m.cable, J0.hand) };
  }
  const cable = m.cable ? mk(svg, "line", { x1: m.cable[0], y1: m.cable[1], stroke: C.iron, "stroke-width": 0.8 }) : null;
  const lever = m.pad ? mk(svg, "line", { stroke: C.prop, "stroke-width": 2.6, "stroke-linecap": "round" }) : null;
  const strut = m.sled && typeof m.sled === "object" ? mk(svg, "line", { stroke: C.prop, "stroke-width": 2.4, "stroke-linecap": "round" }) : null;
  const carriage = m.sled?.rail ? mk(svg, "rect", { width: 9, height: 3.4, rx: 1, ...solid }) : null;
  const sled = m.sled ? mk(svg, "line", { stroke: C.prop, "stroke-width": 4, "stroke-linecap": "round" }) : null;
  const parts = [], anatomy = (opts.style ?? m.style) === "anatomy", A = ANATOMY_COLORS, groups = workingGroups(m);
  const line = { stroke: A.line, "stroke-width": 1, "vector-effect": "non-scaling-stroke", "stroke-linejoin": "round" };
  const part = (shape, p, q, far, off) => {
    if (anatomy) {
      const e = mk(svg, "path", { fill: far ? A.bodyFar : A.body, ...line });
      const mus = (ATLAS[shape] || []).map(x => ({ ...x, e: mk(svg, "path", { fill: groups.has(x.g) ? (far ? C.accentFar : C.accent) : (far ? A.muscleFar : A.muscle), ...line }),
        le: (x.lines || []).map(() => mk(svg, "path", { fill: "none", ...line })) }));
      parts.push({ shape, p, q, off, e, mus });
      return;
    }
    const work = m.work.includes(shape), help = (m.assist || []).includes(shape);
    const e = mk(svg, "path", { fill: work ? (far ? C.accentFar : C.accent) : help ? (far ? C.assistFar : C.assist) : (far ? C.far : C.near) });
    const reg = [];                      // sub-regions of this limb (chest, back, biceps…) lit on top of it
    for (const [name, R] of Object.entries(REGIONS[shape] || {})) {
      const w = m.work.includes(name), h = (m.assist || []).includes(name);
      if (w || h) reg.push({ pts: regionPts(R), w, e: mk(svg, "path", { fill: w ? (far ? C.accentFar : C.accent) : (far ? C.assistFar : C.assist) }) });
    }
    reg.sort((x, y) => x.w - y.w).forEach(r => svg.appendChild(r.e));   // main muscles draw over assisting ones
    parts.push({ shape, p, q, off, e, reg });
  };
  const OFF = [-1.4, 0.4];             // far limbs sit slightly behind
  if (m.a.thigh2 !== undefined) { part("thigh", "hip", "knee2", 1); part("shin", "knee2", "ankle2", 1); part("foot", "ankle2", "toe2", 1); }
  else { part("thigh", "hip", "knee", 1, OFF); part("shin", "knee", "ankle", 1, OFF); part("foot", "ankle", "toe", 1, OFF); }
  if (m.a.upper2 !== undefined) { part("upper", "shoulder", "elbow2", 1); part("fore", "elbow2", "hand2", 1); }
  else { part("upper", "shoulder", "elbow", 1, OFF); part("fore", "elbow", "hand", 1, OFF); }
  const flat = m.support === "plank";   // hands planted on the floor: an open palm, fingers forward, like a side-view foot
  const farHand = mk(svg, flat ? "path" : "circle", { r: 2.4, fill: anatomy ? A.bodyFar : C.far, ...(anatomy ? line : {}) });
  part("neck", "shoulder", "neck"); part("torso", "hip", "shoulder");
  const glute = !anatomy && (m.work.includes("glute") || (m.assist || []).includes("glute")) ? mk(svg, "ellipse", { rx: 4.4, ry: 5.6, fill: m.work.includes("glute") ? C.accent : C.assist }) : null;
  const head = mk(svg, "path", { d: HEAD_PATH, fill: anatomy ? A.body : C.near, ...(anatomy ? line : {}) });
  part("thigh", "hip", "knee"); part("shin", "knee", "ankle"); part("foot", "ankle", "toe");
  part("upper", "shoulder", "elbow"); part("fore", "elbow", "hand");
  const hand = mk(svg, flat ? "path" : "circle", { r: 2.5, fill: anatomy ? A.body : C.near, ...(anatomy ? line : {}) });
  if (m.armEdge) {                     // the near arm swings across the torso (running): a thin ink edge keeps it readable
    const edge = { stroke: C.ink, "stroke-width": 1.1, "vector-effect": "non-scaling-stroke", "stroke-linejoin": "round" };
    parts.slice(-2).forEach(s => { for (const [k, v] of Object.entries(edge)) s.e.setAttribute(k, v); });
    for (const [k, v] of Object.entries(edge)) hand.setAttribute(k, v);
  }
  let grip = null;
  if (m.handle === "rope") grip = { rope: mk(svg, "line", { stroke: C.iron, "stroke-width": 2.2, "stroke-linecap": "round" }), knob: mk(svg, "circle", { r: 1.4, ...solid }) };
  if (m.handle === "vbar") grip = { v: mk(svg, "polyline", { fill: "none", stroke: C.iron, "stroke-width": 1.4, "stroke-linejoin": "round" }) };
  if (grip) svg.appendChild(hand);       // the fist closes over the handle
  const pad = m.pad ? mk(svg, "circle", { r: m.pad.r, fill: C.iron, stroke: C.ink, "stroke-width": 1, "vector-effect": "non-scaling-stroke" }) : null;
  const fingers = m.handGrip ? mk(svg, "path", { fill: "none", stroke: anatomy ? A.body : C.near, "stroke-width": 1.7, "stroke-linecap": "round" }) : null;
  let iron = null;
  if (m.bar === "db") {                // two hex heads on a handle, drawn along local x and rotated into place each frame
    const g = dbGeom(lb), grp = mk(svg, "g", {});
    const r = (x, w, h, rx) => { const e = document.createElementNS(NS, "rect"); for (const [k, v] of Object.entries({ x, y: -h / 2, width: w, height: h, rx, fill: C.iron, stroke: C.line ?? "#0D0B0F", "stroke-width": 1, "vector-effect": "non-scaling-stroke" })) e.setAttribute(k, v); grp.appendChild(e); };
    r(-g.half, g.handle + 2 * g.head, 1.8, 0.9);
    r(-g.half, g.head, g.dia, 0.8 * g.s); r(g.half - g.head, g.head, g.dia, 0.8 * g.s);
    iron = [grp]; svg.appendChild(hand);   // the hand wraps the handle, so it draws on top
  }
  else if (m.bar) iron = [mk(svg, "circle", { r: plateR(lb), fill: C.plate, stroke: C.iron, "stroke-width": 2 }), mk(svg, "circle", { r: 2, fill: C.iron })];
  const d = { svg, m, lb, parts, head, hand, farHand, iron, shadow, glute, cable, sled, fingers, marks, stack, lever, strut, carriage, grip, pad, p: opts.p };
  live.add(d);
  draw(d, opts.p ?? 0);
  return d;
}

export function draw(d, p) {
  const m = d.m, { q, J } = frame(m, p, d.lb);
  const o = (pt, off) => off ? [pt[0] + off[0], pt[1] + off[1]] : pt;
  for (const s of d.parts) {
    const P = o(J[s.p], s.off), Q = o(J[s.q], s.off);
    s.e.setAttribute("d", limbPath(P, Q, SHAPE[s.shape]));
    for (const r of s.reg || []) r.e.setAttribute("d", muscleGeometry(s.shape, P, Q, r.pts).d);
    for (const x of s.mus || []) {
      const g = muscleGeometry(s.shape, P, Q, x.pts);
      x.e.setAttribute("d", g.d);
      x.le.forEach((e, i) => { const [t, f1, f2] = x.lines[i], a = g.at([t, f1]), b = g.at([t, f2]); e.setAttribute("d", `M${a[0].toFixed(2)} ${a[1].toFixed(2)} L${b[0].toFixed(2)} ${b[1].toFixed(2)}`); });
    }
  }
  if (d.glute) {                       // glutes ride the back of the pelvis: behind the hip joint, slightly above it, turning with the torso
    const g = add(add(J.hip, q.torso - 90, 2.6), q.torso, 0.8);
    d.glute.setAttribute("cx", g[0]); d.glute.setAttribute("cy", g[1]);
    d.glute.setAttribute("transform", `rotate(${q.torso} ${g[0]} ${g[1]})`);
  }
  d.head.setAttribute("transform", `translate(${J.head[0]} ${J.head[1]}) rotate(${q.torso + q.head}) scale(${HEAD_SCALE}) translate(1.2 -0.6)`);
  if (m.support === "plank") {         // palm flat: wrist at the hand joint, fingertips forward on the floor
    const palm = (w, off = [0, 0]) => limbPath([w[0] + off[0], w[1] + off[1]], [w[0] + off[0] + 8.6, FLOOR - 0.85], PALM);
    d.hand.setAttribute("d", palm(J.hand)); d.farHand.setAttribute("d", palm(J.hand2 || J.hand, J.hand2 ? [0, 0] : [-1.4, 0.4]));
  }
  d.hand.setAttribute("cx", J.hand[0]); d.hand.setAttribute("cy", J.hand[1]);
  if (d.fingers) {                     // fingers hook over the bar: overhand (palms away) ends in front, underhand (palms toward you) behind
    const B = J.hand, r = 2.9, [a0, a1] = m.handGrip === "over" ? [-80, 115] : [80, -115];
    const P = a => add(B, a, r), A0 = P(a0), A1 = P(a1), f = p => p[0].toFixed(2) + " " + p[1].toFixed(2);
    d.fingers.setAttribute("d", `M${f(A0)} A${r} ${r} 0 1 ${m.handGrip === "over" ? 1 : 0} ${f(A1)}`);
  }
  if (J.hand2) { d.farHand.setAttribute("cx", J.hand2[0]); d.farHand.setAttribute("cy", J.hand2[1]); }
  else { d.farHand.setAttribute("cx", J.hand[0] - 1.4); d.farHand.setAttribute("cy", J.hand[1] + .4); }
  if (d.marks) {                       // treadmill marks slide back at running speed, so the planted foot rides with them
    const gap = 16, o = ((-p * m.speed) % gap + gap) % gap;
    d.marks.forEach((e, i) => { const x = -4 + o + i * gap; e.setAttribute("x1", x); e.setAttribute("x2", Math.min(x + 6, 104)); });
  }
  if (d.shadow) { d.shadow.setAttribute("cx", m.speed ? J.hip[0] : (J.hip[0] + J.ankle[0]) / 2); d.shadow.setAttribute("cy", FLOOR); }
  const set = (e, o) => { for (const k in o) e.setAttribute(k, typeof o[k] === "number" ? o[k].toFixed(2) : o[k]); };
  let cableEnd = J.hand;
  if (d.grip) {                        // handle hangs off the cable end; the cable stops where the handle starts
    const P = m.cable, len = dist(P, J.hand) || 1, u = [(J.hand[0] - P[0]) / len, (J.hand[1] - P[1]) / len], n = [-u[1], u[0]];
    const at = (a, b = 0) => [J.hand[0] + u[0] * a + n[0] * b, J.hand[1] + u[1] * a + n[1] * b];
    if (d.grip.rope) { const a = at(-5), b = at(3); cableEnd = a; set(d.grip.rope, { x1: a[0], y1: a[1], x2: b[0], y2: b[1] }); const k = at(3.6); set(d.grip.knob, { cx: k[0], cy: k[1] }); }
    if (d.grip.v) { const top = at(-5), l = at(0.6, 2.6), r = at(0.6, -2.6); cableEnd = top; set(d.grip.v, { points: [l, top, r, l].map(p => p.map(v => v.toFixed(2)).join(",")).join(" ") }); }
  }
  if (d.cable) set(d.cable, { x2: cableEnd[0], y2: cableEnd[1] });
  if (d.stack) {                       // the stack rises as the cable pays out
    const S = m.stack, lift = Math.max(0, (dist(m.cable, J.hand) - d.stack.len0) * 0.5), cx = S.x + S.w / 2, topY = S.y - lift;
    d.stack.g.setAttribute("transform", `translate(0 ${(-lift).toFixed(2)})`);
    set(d.stack.run, { points: `${m.cable[0]},${S.top} ${cx},${S.top} ${cx},${topY.toFixed(2)}` });
  }
  if (d.pad) {
    const c = padPoint(m, J), pv = typeof m.pad.pivot === "string" ? J[m.pad.pivot] : m.pad.pivot;
    set(d.pad, { cx: c[0], cy: c[1] }); set(d.lever, { x1: pv[0], y1: pv[1], x2: c[0], y2: c[1] });
  }
  if (d.sled) {                        // footplate under the soles, long enough to read as a sled
    const u = D(q.foot), n = [u[1], -u[0]], s = [(J.ankle[0] + J.toe[0]) / 2 - n[0] * 3.2, (J.ankle[1] + J.toe[1]) / 2 - n[1] * 3.2];
    d.sled.setAttribute("x1", s[0] - u[0] * 9); d.sled.setAttribute("y1", s[1] - u[1] * 9);
    d.sled.setAttribute("x2", s[0] + u[0] * 9); d.sled.setAttribute("y2", s[1] + u[1] * 9);
    if (d.strut) { const to = m.sled.rail ? [s[0], m.sled.rail] : m.sled.to; set(d.strut, { x1: s[0], y1: s[1], x2: to[0], y2: to[1] }); }
    if (d.carriage) set(d.carriage, { x: s[0] - 4.5, y: m.sled.rail - 1.7 });
  }
  if (d.iron) {
    const at = J.bar;
    if (m.bar === "db") d.iron[0].setAttribute("transform", `translate(${at[0].toFixed(2)} ${at[1].toFixed(2)}) rotate(${(dbAxis(J) - 90).toFixed(1)})`);
    else d.iron.forEach(e => { e.setAttribute("cx", at[0]); e.setAttribute("cy", at[1]); });
  }
}

let running = false;
export function start() {
  if (running) return; running = true;
  const tick = now => {
    for (const d of live) {
      if (!d.svg.isConnected) { live.delete(d); continue; }
      if (d.p === undefined) draw(d, phase(d.m, now / 1000));
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
