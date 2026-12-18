/* SlyReversi engine: reversi on a board of 8 x 8 (or 6 x 6 to learn). A Sly Solutions project (https://slysolutions.nl).
   Own work, no dependencies. One function that uses nothing outside itself, so it can also run in a Worker.

   The board is two bitboards, one per colour, each kept as two 32-bit halves (lo: squares 0 to 31, hi: 32 to 63).
   Square s = row * 8 + column, row 0 at the top, column 0 at the left (a1 is the top left square, as is usual for
   this game). A board of 6 x 6 uses the top left part of the same grid; a mask of valid squares keeps moves inside it.

   Rules: dark moves first; a move must turn over at least one disc of the other colour (in a straight line between
   the new disc and another disc of your own, in any of the eight directions); with no move you pass; the game ends
   when neither side can move, and the most discs wins.

   Search: alpha-beta (principal variation search) with iterative deepening and a table of known positions. The
   evaluation weighs mobility, corners, the squares next to an empty corner, stable discs, the frontier (discs next to
   an empty square), edges and parity. Near the end the game is worked out exactly: the score is then the real final
   disc difference. */
function SlyReversiEngine() {
'use strict';
const INF = 32000, WIN = 10000, MAXPLY = 80;
const NOT_A = 0xFEFEFEFE | 0, NOT_H = 0x7F7F7F7F, INNER = 0x7E7E7E7E;

let N = 8, VLo = -1, VHi = -1, TOTAL = 60;
/* The position: dark and light, and whose turn it is (1 dark, -1 light). The page keeps the moves; set() replays them. */
let dLo = 0, dHi = 0, wLo = 0, wHi = 0, turn = 1;

/* ---------- Bit helpers. Results of the two-half operations come back in SL / SH. ---------- */
let SL = 0, SH = 0;
function pc(x) { x = x - ((x >>> 1) & 0x55555555); x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); x = (x + (x >>> 4)) & 0x0F0F0F0F; return Math.imul(x, 0x01010101) >>> 24; }
function shl(lo, hi, n) { SH = (hi << n) | (lo >>> (32 - n)); SL = lo << n; }
function shr(lo, hi, n) { SL = (lo >>> n) | (hi << (32 - n)); SH = hi >>> n; }
function bitOf(s) { return s < 32 ? [1 << s, 0] : [0, 1 << (s - 32)]; }
function has(lo, hi, s) { return s < 32 ? (lo >>> s) & 1 : (hi >>> (s - 32)) & 1; }
function low(x) { return 31 - Math.clz32(x & -x); }

/* ---------- Moves: every empty square that turns over at least one disc. Result in RL / RH. ---------- */
let RL = 0, RH = 0;
const SHIFTS = [1, 7, 8, 9];
function gen(pLo, pHi, oLo, oHi) {
  const eLo = ~(pLo | oLo) & VLo, eHi = ~(pHi | oHi) & VHi;
  const iLo = oLo & INNER, iHi = oHi & INNER;          // other discs away from the side columns: no wrap to the next row
  let mLo = 0, mHi = 0;
  for (let k = 0; k < 4; k++) {
    const n = SHIFTS[k], ml = n === 8 ? oLo : iLo, mh = n === 8 ? oHi : iHi;
    let xl, xh;
    shl(pLo, pHi, n); xl = SL & ml; xh = SH & mh;
    for (let j = 0; j < 5; j++) { shl(xl, xh, n); xl |= SL & ml; xh |= SH & mh; }
    shl(xl, xh, n); mLo |= SL & eLo; mHi |= SH & eHi;
    shr(pLo, pHi, n); xl = SL & ml; xh = SH & mh;
    for (let j = 0; j < 5; j++) { shr(xl, xh, n); xl |= SL & ml; xh |= SH & mh; }
    shr(xl, xh, n); mLo |= SL & eLo; mHi |= SH & eHi;
  }
  RL = mLo; RH = mHi;
}
/* The discs a move on square s turns over. Result in FL / FH (empty when the move is not legal). */
let FL = 0, FH = 0;
function flips(s, pLo, pHi, oLo, oHi) {
  const bl = s < 32 ? 1 << s : 0, bh = s < 32 ? 0 : 1 << (s - 32);
  const iLo = oLo & INNER, iHi = oHi & INNER;
  let fl = 0, fh = 0;
  for (let k = 0; k < 4; k++) {
    const n = SHIFTS[k], ml = n === 8 ? oLo : iLo, mh = n === 8 ? oHi : iHi;
    for (let dir = 0; dir < 2; dir++) {
      let al = 0, ah = 0, cl, ch;
      if (dir) shr(bl, bh, n); else shl(bl, bh, n);
      cl = SL; ch = SH;
      while ((cl & ml) | (ch & mh)) { al |= cl; ah |= ch; if (dir) shr(cl, ch, n); else shl(cl, ch, n); cl = SL; ch = SH; }
      if ((cl & pLo) | (ch & pHi)) { fl |= al; fh |= ah; }
    }
  }
  FL = fl; FH = fh;
}
/* Squares of a bitboard as a list */
function squares(lo, hi) { const out = []; while (lo) { out.push(low(lo)); lo &= lo - 1; } while (hi) { out.push(32 + low(hi)); hi &= hi - 1; } return out; }

/* ---------- Board size and the squares that matter to the evaluation ---------- */
let CORNERS = [], XSQ = [], CSQ = [], WSQ = new Int16Array(64);
let edgeLo = 0, edgeHi = 0, cornLo = 0, cornHi = 0;
let LINES = [], BH = [0, 0], BV = [0, 0], BD = [0, 0];
function setSize(n) {
  N = n === 6 ? 6 : 8; TOTAL = N * N - 4;
  VLo = 0; VHi = 0; edgeLo = edgeHi = cornLo = cornHi = 0;
  const add = (arr, s) => { if (s < 32) arr[0] |= 1 << s; else arr[1] |= 1 << (s - 32); };
  const V = [0, 0], E = [0, 0], C = [0, 0]; BH = [0, 0]; BV = [0, 0]; BD = [0, 0];
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) {
    const s = r * 8 + c, edge = r === 0 || c === 0 || r === N - 1 || c === N - 1;
    add(V, s); if (edge) { add(E, s); add(BD, s); }
    if (c === 0 || c === N - 1) add(BH, s);
    if (r === 0 || r === N - 1) add(BV, s);
    if ((r === 0 || r === N - 1) && (c === 0 || c === N - 1)) add(C, s);
    /* a static weight per square, used to order moves: corners first, the squares next to a corner last */
    const rr = Math.min(r, N - 1 - r), cc = Math.min(c, N - 1 - c);
    WSQ[s] = rr === 0 && cc === 0 ? 100 : rr + cc === 1 ? -20 : rr === 1 && cc === 1 ? -50 : rr === 0 || cc === 0 ? 10 : rr === 1 || cc === 1 ? -3 : 1;
  }
  VLo = V[0]; VHi = V[1]; edgeLo = E[0]; edgeHi = E[1]; cornLo = C[0]; cornHi = C[1];
  const m = N - 1, at = (r, c) => r * 8 + c;
  CORNERS = [at(0, 0), at(0, m), at(m, 0), at(m, m)];
  XSQ = [at(1, 1), at(1, m - 1), at(m - 1, 1), at(m - 1, m - 1)];
  CSQ = [[at(0, 1), at(1, 0)], [at(0, m - 1), at(1, m)], [at(m, 1), at(m - 1, 0)], [at(m, m - 1), at(m - 1, m)]];
  /* every line (rows, columns, both diagonals) as a mask, for "this line is full" in the stability count */
  LINES = [];
  const line = (cells, axis) => { const L = [0, 0]; cells.forEach(([r, c]) => add(L, at(r, c))); LINES.push({ lo: L[0], hi: L[1], axis }); };
  for (let i = 0; i < N; i++) { line([...Array(N)].map((_, j) => [i, j]), 0); line([...Array(N)].map((_, j) => [j, i]), 1); }
  for (let k = -(N - 1); k <= N - 1; k++) {
    const d1 = [], d2 = [];
    for (let r = 0; r < N; r++) { const c1 = r + k, c2 = N - 1 - r + k; if (c1 >= 0 && c1 < N) d1.push([r, c1]); if (c2 >= 0 && c2 < N) d2.push([r, c2]); }
    line(d1, 2); line(d2, 3);
  }
}
function startPos() {
  const a = N / 2 - 1, b = N / 2, at = (r, c) => r * 8 + c;
  dLo = dHi = wLo = wHi = 0; turn = 1;
  const put = (s, dark) => { const [l, h] = bitOf(s); if (dark) { dLo |= l; dHi |= h; } else { wLo |= l; wHi |= h; } };
  put(at(a, a), false); put(at(b, b), false); put(at(a, b), true); put(at(b, a), true);
}

/* ---------- The position for the page ---------- */
function mine() { return turn === 1 ? [dLo, dHi, wLo, wHi] : [wLo, wHi, dLo, dHi]; }
function legal() { const p = mine(); gen(p[0], p[1], p[2], p[3]); return squares(RL, RH); }
function oppLegal() { const p = mine(); gen(p[2], p[3], p[0], p[1]); return squares(RL, RH); }
/* Play square s for the side to move (or -1 to pass). Returns the turned squares, or null when the move is not legal. */
function play(s) {
  const p = mine();
  if (s < 0) { gen(p[0], p[1], p[2], p[3]); if (RL | RH) return null; turn = -turn; return []; }
  if (!has(VLo, VHi, s) || has(p[0] | p[2], p[1] | p[3], s)) return null;
  flips(s, p[0], p[1], p[2], p[3]); if (!(FL | FH)) return null;
  const [bl, bh] = bitOf(s), fl = FL, fh = FH;
  if (turn === 1) { dLo |= bl | fl; dHi |= bh | fh; wLo &= ~fl; wHi &= ~fh; }
  else { wLo |= bl | fl; wHi |= bh | fh; dLo &= ~fl; dHi &= ~fh; }
  turn = -turn;
  return squares(fl, fh);
}
/* size 6 or 8, and the moves from the start (-1 is a pass). Stops at the first move that is not legal; gives how many were played. */
function set(size, moves) {
  setSize(size); startPos();
  let n = 0;
  for (const m of moves || []) { if (!play(m)) break; n++; }
  return n;
}
function at(s) { return has(dLo, dHi, s) ? 1 : has(wLo, wHi, s) ? -1 : 0; }
function count() { return { d: pc(dLo) + pc(dHi), w: pc(wLo) + pc(wHi), e: pc(~(dLo | wLo) & VLo) + pc(~(dHi | wHi) & VHi) }; }
function over() { if (legal().length) return false; return !oppLegal().length; }

/* ---------- Evaluation, seen from the side to move. One disc at the end is 100. ---------- */
function dilate(lo, hi) {                               // the squares next to any square of lo / hi, in 8 directions
  let l = 0, h = 0;
  shl(lo, hi, 1); l |= SL & NOT_A; h |= SH & NOT_A;  shr(lo, hi, 1); l |= SL & NOT_H; h |= SH & NOT_H;
  shl(lo, hi, 8); l |= SL; h |= SH;                  shr(lo, hi, 8); l |= SL; h |= SH;
  shl(lo, hi, 9); l |= SL & NOT_A; h |= SH & NOT_A;  shr(lo, hi, 9); l |= SL & NOT_H; h |= SH & NOT_H;
  shl(lo, hi, 7); l |= SL & NOT_H; h |= SH & NOT_H;  shr(lo, hi, 7); l |= SL & NOT_A; h |= SH & NOT_A;
  SL = l; SH = h;
}
/* Stable discs: a disc that can never be turned. In each of the four lines through it, either the line is full, or
   on one side there is the edge or a stable disc of the same colour. Grows from the corners until nothing changes.
   This misses a few stable discs, but never counts one that is not. */
let full = [[0, 0], [0, 0], [0, 0], [0, 0]];
function fullLines(occLo, occHi) {
  full = [[0, 0], [0, 0], [0, 0], [0, 0]];
  for (const L of LINES) if ((occLo & L.lo) === L.lo && (occHi & L.hi) === L.hi) { full[L.axis][0] |= L.lo; full[L.axis][1] |= L.hi; }
}
function stable(pLo, pHi) {
  let sl = 0, sh = 0;
  for (let it = 0; it < 12; it++) {
    let hl, hh, vl, vh, al, ah, bl2, bh2;
    shl(sl, sh, 1); hl = SL & NOT_A; hh = SH & NOT_A; shr(sl, sh, 1); hl |= SL & NOT_H; hh |= SH & NOT_H;
    hl |= BH[0] | full[0][0]; hh |= BH[1] | full[0][1];
    shl(sl, sh, 8); vl = SL; vh = SH; shr(sl, sh, 8); vl |= SL; vh |= SH;
    vl |= BV[0] | full[1][0]; vh |= BV[1] | full[1][1];
    shl(sl, sh, 9); al = SL & NOT_A; ah = SH & NOT_A; shr(sl, sh, 9); al |= SL & NOT_H; ah |= SH & NOT_H;
    al |= BD[0] | full[2][0]; ah |= BD[1] | full[2][1];
    shl(sl, sh, 7); bl2 = SL & NOT_H; bh2 = SH & NOT_H; shr(sl, sh, 7); bl2 |= SL & NOT_A; bh2 |= SH & NOT_A;
    bl2 |= BD[0] | full[3][0]; bh2 |= BD[1] | full[3][1];
    const nl = sl | (pLo & hl & vl & al & bl2), nh = sh | (pHi & hh & vh & ah & bh2);
    if (nl === sl && nh === sh) break;
    sl = nl; sh = nh;
  }
  return pc(sl) + pc(sh);
}
/* The parts of the evaluation, for the nerd panel and the hints. W: the weights at this stage of the game. */
function weights(e) {
  const t = Math.max(0, Math.min(1, e / TOTAL));        // 1 at the start, 0 at the end
  const L = (a, b) => Math.round(b + (a - b) * t);       // a at the start, b at the end
  return { mob: L(75, 35), front: L(35, 10), corner: L(700, 900), x: L(260, 60), c: L(90, 20), stab: L(60, 160), edge: L(0, 15), disc: e > 20 ? -3 : Math.round((20 - e) * 4), par: e <= 18 ? 70 : 0 };
}
function parts(pLo, pHi, oLo, oHi) {
  const eLo = ~(pLo | oLo) & VLo, eHi = ~(pHi | oHi) & VHi, e = pc(eLo) + pc(eHi);
  gen(pLo, pHi, oLo, oHi); const mm = pc(RL) + pc(RH);
  gen(oLo, oHi, pLo, pHi); const om = pc(RL) + pc(RH);
  dilate(eLo, eHi); const frLo = SL, frHi = SH;
  const pf = pc(pLo & frLo) + pc(pHi & frHi), of = pc(oLo & frLo) + pc(oHi & frHi);
  let pcn = 0, ocn = 0, px = 0, ox = 0, pcc = 0, occ = 0;
  for (let i = 0; i < 4; i++) {
    const c = CORNERS[i];
    if (has(pLo, pHi, c)) pcn++; else if (has(oLo, oHi, c)) ocn++;
    else {
      if (has(pLo, pHi, XSQ[i])) px++; else if (has(oLo, oHi, XSQ[i])) ox++;
      for (const q of CSQ[i]) { if (has(pLo, pHi, q)) pcc++; else if (has(oLo, oHi, q)) occ++; }
    }
  }
  let ps = 0, os = 0;
  if (((pLo | oLo) & cornLo) | ((pHi | oHi) & cornHi)) { fullLines(pLo | oLo, pHi | oHi); ps = stable(pLo, pHi); os = stable(oLo, oHi); }
  const pe = pc(pLo & edgeLo) + pc(pHi & edgeHi), oe = pc(oLo & edgeLo) + pc(oHi & edgeHi);
  const pd = pc(pLo) + pc(pHi), od = pc(oLo) + pc(oHi);
  return { e, mob: [mm, om], front: [pf, of], corner: [pcn, ocn], x: [px, ox], c: [pcc, occ], stab: [ps, os], edge: [pe, oe], disc: [pd, od] };
}
function evalParts(f) {
  const W = weights(f.e);
  const v = {
    mob: W.mob * (f.mob[0] - f.mob[1]), front: W.front * (f.front[1] - f.front[0]), corner: W.corner * (f.corner[0] - f.corner[1]),
    x: W.x * (f.x[1] - f.x[0]), c: W.c * (f.c[1] - f.c[0]), stab: W.stab * (f.stab[0] - f.stab[1]), edge: W.edge * (f.edge[0] - f.edge[1]),
    disc: W.disc * (f.disc[0] - f.disc[1]), par: f.e & 1 ? W.par : -W.par,
  };
  let s = 0; for (const k in v) s += v[k];
  return { v, s: Math.max(-4000, Math.min(4000, s)) };
}
function evaluate(pLo, pHi, oLo, oHi) { return evalParts(parts(pLo, pHi, oLo, oHi)).s; }
function final(pLo, pHi, oLo, oHi) { const d = pc(pLo) + pc(pHi) - pc(oLo) - pc(oHi); return d > 0 ? WIN + d * 100 : d < 0 ? -WIN + d * 100 : 0; }

/* ---------- Table of known positions: two 32-bit checks from the four halves ---------- */
const TTB = 18, TTM = (1 << TTB) - 1;
const tA = new Int32Array(1 << TTB), tB = new Int32Array(1 << TTB), tS = new Int16Array(1 << TTB), tM = new Int8Array(1 << TTB), tD = new Int8Array(1 << TTB), tF = new Int8Array(1 << TTB);
let HA = 0, HB = 0;
function hash(a, b, c, d) {
  let h = Math.imul(a ^ 0x2545F491, 0x9E3779B1); h ^= h >>> 15; h = Math.imul(h ^ b, 0x85EBCA77); h ^= h >>> 13;
  h = Math.imul(h ^ c, 0xC2B2AE3D); h ^= h >>> 16; h = Math.imul(h ^ d, 0x27D4EB2F); h ^= h >>> 15; HA = h | 0;
  let g = Math.imul(d ^ 0x68E31DA4, 0x165667B1); g ^= g >>> 13; g = Math.imul(g ^ c, 0xD3A2646C); g ^= g >>> 15;
  g = Math.imul(g ^ b, 0xFD7046C5); g ^= g >>> 16; g = Math.imul(g ^ a, 0xB55A4F09); g ^= g >>> 15; HB = g | 0;
}

/* ---------- Search ---------- */
const MV = [], SC = [];
for (let i = 0; i <= MAXPLY + 1; i++) { MV.push(new Int8Array(40)); SC.push(new Int32Array(40)); }
let nodes = 0, stopAt = Infinity, aborted = false;
function tick() { if ((++nodes & 1023) === 0 && Date.now() > stopAt) aborted = true; return aborted; }
/* Fill MV[ply] with the moves in lo / hi and order them: the move from the table first, then (deep enough) the moves
   that leave the other side the fewest replies, then by the weight of the square. Gives the number of moves. */
function order(ply, lo, hi, pLo, pHi, oLo, oHi, ttm, deep) {
  const M = MV[ply], S = SC[ply]; let n = 0;
  while (lo) { M[n++] = low(lo); lo &= lo - 1; }
  while (hi) { M[n++] = 32 + low(hi); hi &= hi - 1; }
  for (let i = 0; i < n; i++) {
    const s = M[i];
    if (s === ttm) { S[i] = 1e7; continue; }
    let v = WSQ[s] * 16;
    if (deep) {
      flips(s, pLo, pHi, oLo, oHi);
      const bl = s < 32 ? 1 << s : 0, bh = s < 32 ? 0 : 1 << (s - 32);
      gen(oLo & ~FL, oHi & ~FH, pLo | FL | bl, pHi | FH | bh);
      v -= (pc(RL) + pc(RH)) * 120;
      if ((RL & cornLo) | (RH & cornHi)) v -= 1500;     // gives a corner away
    }
    S[i] = v;
  }
  for (let i = 1; i < n; i++) {                           // insertion sort, best first
    const m = M[i], v = S[i]; let j = i - 1;
    while (j >= 0 && S[j] < v) { M[j + 1] = M[j]; S[j + 1] = S[j]; j--; }
    M[j + 1] = m; S[j + 1] = v;
  }
  return n;
}
function search(pLo, pHi, oLo, oHi, d, a, b, ply, passed) {
  if (tick()) return 0;
  if (d <= 0 || ply >= MAXPLY) return ((~(pLo | oLo) & VLo) | (~(pHi | oHi) & VHi)) ? evaluate(pLo, pHi, oLo, oHi) : final(pLo, pHi, oLo, oHi);
  gen(pLo, pHi, oLo, oHi); const mLo = RL, mHi = RH;
  if (!(mLo | mHi)) {
    if (passed) return final(pLo, pHi, oLo, oHi);
    return -search(oLo, oHi, pLo, pHi, d, -b, -a, ply + 1, true);
  }
  hash(pLo, pHi, oLo, oHi); const ha = HA, hb = HB, idx = ha & TTM; let ttm = -1;
  if (tA[idx] === ha && tB[idx] === hb) {
    ttm = tM[idx];
    if (tD[idx] >= d && b - a === 1) {
      const s = tS[idx], f = tF[idx];
      if (f === 0 || (f === 1 && s >= b) || (f === 2 && s <= a)) return s;
    }
  }
  const n = order(ply, mLo, mHi, pLo, pHi, oLo, oHi, ttm, d >= 3), M = MV[ply];
  let best = -INF, bm = M[0]; const a0 = a;
  for (let i = 0; i < n; i++) {
    const s = M[i];
    flips(s, pLo, pHi, oLo, oHi);
    const bl = s < 32 ? 1 << s : 0, bh = s < 32 ? 0 : 1 << (s - 32);
    const nl = pLo | FL | bl, nh = pHi | FH | bh, ol = oLo & ~FL, oh = oHi & ~FH;
    let v;
    if (i === 0) v = -search(ol, oh, nl, nh, d - 1, -b, -a, ply + 1, false);
    else {
      v = -search(ol, oh, nl, nh, d - 1, -a - 1, -a, ply + 1, false);
      if (v > a && v < b) v = -search(ol, oh, nl, nh, d - 1, -b, -a, ply + 1, false);
    }
    if (aborted) return 0;
    if (v > best) { best = v; bm = s; if (v > a) { a = v; if (v >= b) break; } }
  }
  tA[idx] = ha; tB[idx] = hb; tM[idx] = bm; tS[idx] = best; tD[idx] = d; tF[idx] = best <= a0 ? 2 : best >= b ? 1 : 0;
  return best;
}
/* Exact end: the final disc difference with best play by both, worked out to the last square. */
const eTA = new Int32Array(1 << 16), eTB = new Int32Array(1 << 16), eTS = new Int8Array(1 << 16), eTM = new Int8Array(1 << 16), eTF = new Int8Array(1 << 16);
function solve(pLo, pHi, oLo, oHi, a, b, ply, passed, e) {
  if (tick()) return 0;
  if (e === 0) return pc(pLo) + pc(pHi) - pc(oLo) - pc(oHi);
  gen(pLo, pHi, oLo, oHi); const mLo = RL, mHi = RH;
  if (!(mLo | mHi)) {
    if (passed) return pc(pLo) + pc(pHi) - pc(oLo) - pc(oHi);
    return -solve(oLo, oHi, pLo, pHi, -b, -a, ply + 1, true, e);
  }
  let idx = -1, ttm = -1, ha = 0, hb = 0;
  if (e >= 7) {
    hash(pLo, pHi, oLo, oHi); ha = HA; hb = HB; idx = ha & 0xFFFF;
    if (eTA[idx] === ha && eTB[idx] === hb) {
      ttm = eTM[idx]; const s = eTS[idx], f = eTF[idx];
      if (f === 0 || (f === 1 && s >= b) || (f === 2 && s <= a)) return s;
    }
  }
  const n = order(ply, mLo, mHi, pLo, pHi, oLo, oHi, ttm, e >= 6), M = MV[ply];
  let best = -INF, bm = M[0]; const a0 = a;
  for (let i = 0; i < n; i++) {
    const s = M[i];
    flips(s, pLo, pHi, oLo, oHi);
    const bl = s < 32 ? 1 << s : 0, bh = s < 32 ? 0 : 1 << (s - 32);
    const nl = pLo | FL | bl, nh = pHi | FH | bh, ol = oLo & ~FL, oh = oHi & ~FH;
    let v;
    if (i === 0) v = -solve(ol, oh, nl, nh, -b, -a, ply + 1, false, e - 1);
    else {
      v = -solve(ol, oh, nl, nh, -a - 1, -a, ply + 1, false, e - 1);
      if (v > a && v < b) v = -solve(ol, oh, nl, nh, -b, -a, ply + 1, false, e - 1);
    }
    if (aborted) return 0;
    if (v > best) { best = v; bm = s; if (v > a) { a = v; if (v >= b) break; } }
  }
  if (idx >= 0) { eTA[idx] = ha; eTB[idx] = hb; eTS[idx] = best; eTM[idx] = bm; eTF[idx] = best <= a0 ? 2 : best >= b ? 1 : 0; }
  return best;
}
function toScore(diff) { return diff > 0 ? WIN + diff * 100 : diff < 0 ? -WIN + diff * 100 : 0; }

/* The best line from the table, as far as it goes */
function pvFrom(first) {
  const out = [first], p = mine(); let pLo = p[0], pHi = p[1], oLo = p[2], oHi = p[3], s = first;
  for (let k = 0; k < 14; k++) {
    if (s >= 0) {
      flips(s, pLo, pHi, oLo, oHi); const [bl, bh] = bitOf(s);
      const nl = pLo | FL | bl, nh = pHi | FH | bh; pLo = oLo & ~FL; pHi = oHi & ~FH; oLo = nl; oHi = nh;
    } else { const t1 = pLo, t2 = pHi; pLo = oLo; pHi = oHi; oLo = t1; oHi = t2; }
    gen(pLo, pHi, oLo, oHi);
    if (!(RL | RH)) { gen(oLo, oHi, pLo, pHi); if (!(RL | RH)) break; s = -1; out.push(-1); continue; }
    hash(pLo, pHi, oLo, oHi); const idx = HA & TTM;
    if (tA[idx] !== HA || tB[idx] !== HB) break;
    s = tM[idx]; if (!has(RL, RH, s)) break;
    out.push(s);
  }
  return out;
}

/* think(o) for the side to move. o: {depth, time (ms), exact (solve exactly from this many empty squares),
   noise (random spread on the score, for the weak levels), rand (0..1, chance of a random move), all (a full score for
   every move, for hints, coach and analysis), onInfo}. Returns {move, score, pv, depth, nodes, ms, exact, all} or null
   when there is no move (then the side passes). The score: 100 per disc; above 10000 a certain win. */
function think(o) {
  o = o || {};
  const t0 = Date.now(); nodes = 0; aborted = false; stopAt = Infinity; let budget = o.time || 0;
  const p = mine(), pLo = p[0], pHi = p[1], oLo = p[2], oHi = p[3];
  gen(pLo, pHi, oLo, oHi); const roots = squares(RL, RH);
  if (!roots.length) return null;
  const e = count().e;
  const child = s => { flips(s, pLo, pHi, oLo, oHi); const [bl, bh] = bitOf(s); return [oLo & ~FL, oHi & ~FH, pLo | FL | bl, pHi | FH | bh]; };
  if (o.rand && Math.random() < o.rand) { const m = roots[Math.random() * roots.length | 0]; return { move: m, score: 0, pv: [m], depth: 0, nodes: 0, ms: 0, random: true, all: null }; }
  if (o.noise) {
    const dd = Math.max(1, o.depth || 1); let best = null, bs = -Infinity, real = 0; const all = [];
    for (const s of roots) {
      const c = child(s), v = -search(c[0], c[1], c[2], c[3], dd - 1, -INF, INF, 1, false);
      all.push({ m: s, s: v });
      const x = v + (Math.random() * 2 - 1) * o.noise;
      if (x > bs) { bs = x; best = s; real = v; }
    }
    return { move: best, score: real, pv: [best], depth: dd, nodes, ms: Date.now() - t0, all };
  }
  /* exact at the end of the game */
  if (o.exact && e <= o.exact) {
    stopAt = o.time ? t0 + o.time * (o.all ? 3 : 1.5) : Infinity;
    const list = roots.map(s => ({ m: s, s: 0 }));
    let a = -INF, bestI = 0;
    for (let i = 0; i < list.length; i++) {
      const c = child(list[i].m);
      let v;
      if (o.all || i === 0) v = -solve(c[0], c[1], c[2], c[3], -INF, INF, 1, false, e - 1);
      else { v = -solve(c[0], c[1], c[2], c[3], -a - 1, -a, 1, false, e - 1); if (v > a && !aborted) v = -solve(c[0], c[1], c[2], c[3], -INF, -a, 1, false, e - 1); }
      if (aborted) break;
      list[i].s = v; list[i].low = !o.all && i > 0 && v <= a;
      if (v > a) { a = v; bestI = i; }
    }
    if (!aborted) {
      const res = { move: list[bestI].m, score: toScore(a), diff: a, depth: e, nodes, ms: Date.now() - t0, exact: true };
      res.all = o.all ? list.map(x => ({ m: x.m, s: toScore(x.s), diff: x.s })) : null;
      res.pv = pvExact(res.move);
      if (o.onInfo) o.onInfo(res);
      return res;
    }
    aborted = false; nodes = 0; budget = o.time ? o.time * 0.6 : 0;
  }
  /* iterative deepening (after an exact end that took too long: with a fresh, shorter budget) */
  stopAt = Infinity; const t1 = Date.now();
  let list = roots.map(s => ({ m: s, s: -INF }));
  list.sort((x, y) => WSQ[y.m] - WSQ[x.m]);
  let res = { move: list[0].m, score: 0, pv: [list[0].m], depth: 0, nodes: 0, ms: 0, all: null };
  const maxD = Math.min(o.depth || 60, e, 60);
  for (let d = 1; d <= maxD; d++) {
    if (d > 1 && budget) stopAt = t1 + budget;
    let a = -INF; const got = [];
    for (let i = 0; i < list.length; i++) {
      const c = child(list[i].m);
      let v;
      if (o.all || i === 0) v = -search(c[0], c[1], c[2], c[3], d - 1, -INF, INF, 1, false);
      else { v = -search(c[0], c[1], c[2], c[3], d - 1, -a - 1, -a, 1, false); if (v > a && !aborted) v = -search(c[0], c[1], c[2], c[3], d - 1, -INF, -a, 1, false); }
      if (aborted) break;
      got.push({ m: list[i].m, s: v, low: !o.all && i > 0 && v <= a });
      if (v > a) a = v;
    }
    if (aborted && !got.length) break;
    const done = !aborted;
    got.sort((x, y) => y.s - x.s);
    if (done) list = got.concat([]); else { const seen = got.map(x => x.m); list = got.concat(list.filter(x => seen.indexOf(x.m) < 0)); }
    /* stopped early: the best move among those finished at this depth (the first one is always the old best) */
    if (done || got[0].s > res.score || res.depth === 0) {
      res ={ move: got[0].m, score: got[0].s, pv: pvFrom(got[0].m), depth: d, nodes, ms: Date.now() - t0, all: o.all && done ? got.map(x => ({ m: x.m, s: x.s })) : res.all, exact: false };
      if (Math.abs(got[0].s) >= WIN && done) res.exact = true;
    }
    if (o.onInfo) o.onInfo(res);
    if (aborted) break;
    if (Math.abs(a) >= WIN) break;                       // the end of the game is in sight: nothing more to learn
    if (list.length === 1 && d >= 2 && !o.all) break;
    if (budget && Date.now() - t1 > budget * 0.5) break;
  }
  res.nodes = nodes; res.ms = Date.now() - t0;
  return res;
}
/* The best line in an exact end: play the best reply at every step (cheap, the end is small) */
function pvExact(first) {
  const out = [first];
  const save = [dLo, dHi, wLo, wHi, turn];
  play(first);
  for (let k = 0; k < 10; k++) {
    const ls = legal();
    if (!ls.length) { if (!oppLegal().length) break; play(-1); out.push(-1); continue; }
    const p = mine(); let best = -INF, bm = ls[0];
    const e = count().e;
    if (e > 12) break;
    for (const s of ls) {
      flips(s, p[0], p[1], p[2], p[3]); const [bl, bh] = bitOf(s);
      const v = -solve(p[2] & ~FL, p[3] & ~FH, p[0] | FL | bl, p[1] | FH | bh, -INF, INF, 1, false, e - 1);
      if (v > best) { best = v; bm = s; }
    }
    out.push(bm); play(bm);
  }
  [dLo, dHi, wLo, wHi, turn] = save;
  return out;
}

/* ---------- For hints and the coach: what a move does ---------- */
function about(s) {
  const p = mine(), pLo = p[0], pHi = p[1], oLo = p[2], oHi = p[3];
  const before = parts(pLo, pHi, oLo, oHi);
  gen(oLo, oHi, pLo, pHi); const oppCornerBefore = squares(RL & cornLo, RH & cornHi);
  flips(s, pLo, pHi, oLo, oHi); const n = pc(FL) + pc(FH), [bl, bh] = bitOf(s);
  const nl = pLo | FL | bl, nh = pHi | FH | bh, ol = oLo & ~FL, oh = oHi & ~FH;
  const after = parts(nl, nh, ol, oh);                   // still seen from the mover: mob[1] is what the other side has
  gen(ol, oh, nl, nh); const oppCornerAfter = squares(RL & cornLo, RH & cornHi);
  const ci = XSQ.indexOf(s), cj = CSQ.findIndex(q => q.indexOf(s) >= 0), corner = CORNERS.indexOf(s);
  const nearCorner = ci >= 0 ? CORNERS[ci] : cj >= 0 ? CORNERS[cj] : -1;
  return {
    s, flips: n, corner: corner >= 0,
    xsq: ci >= 0 && !has(pLo | oLo, pHi | oHi, CORNERS[ci]), csq: cj >= 0 && !has(pLo | oLo, pHi | oHi, CORNERS[cj]), nearCorner,
    edge: !!has(edgeLo, edgeHi, s),
    oppMob: [before.mob[1], after.mob[1]], myMob: [before.mob[0], after.mob[0]],
    front: [before.front[0], after.front[0]], stab: [before.stab[0], after.stab[0]],
    givesCorner: oppCornerAfter.filter(c => oppCornerBefore.indexOf(c) < 0), takesCornerAway: oppCornerBefore.filter(c => oppCornerAfter.indexOf(c) < 0),
    empties: before.e,
  };
}
/* The evaluation of the position on the board, in parts (nerd panel) */
function explainEval() { const p = mine(), f = parts(p[0], p[1], p[2], p[3]); return Object.assign(evalParts(f), { f, w: weights(f.e) }); }

/* ---------- Perft: the number of end positions after d moves, to check the move generator. A pass counts as a move;
   a game that ends before depth d counts once (as in the published numbers). ---------- */
function perftRec(pLo, pHi, oLo, oHi, d, passed) {
  if (d === 0) return 1;
  gen(pLo, pHi, oLo, oHi); let lo = RL, hi = RH;
  if (!(lo | hi)) return passed ? 1 : perftRec(oLo, oHi, pLo, pHi, d - 1, true);
  let n = 0;
  while (lo | hi) {
    let s; if (lo) { s = low(lo); lo &= lo - 1; } else { s = 32 + low(hi); hi &= hi - 1; }
    flips(s, pLo, pHi, oLo, oHi); const bl = s < 32 ? 1 << s : 0, bh = s < 32 ? 0 : 1 << (s - 32);
    n += perftRec(oLo & ~FL, oHi & ~FH, pLo | FL | bl, pHi | FH | bh, d - 1, false);
  }
  return n;
}
function perft(d) { const p = mine(); return perftRec(p[0], p[1], p[2], p[3], d, false); }

/* Square names: a to h from left to right, 1 to 8 from top to bottom */
function name(s) { return s < 0 ? '--' : 'abcdefgh'[s & 7] + ((s >> 3) + 1); }
function parse(t) { if (t === '--') return -1; const c = 'abcdefgh'.indexOf(t[0]), r = +t[1] - 1; return c >= 0 && c < N && r >= 0 && r < N && t.length === 2 ? r * 8 + c : null; }

setSize(8); startPos();
return {
  set, setSize, legal, oppLegal, play, at, count, over, side: () => turn, size: () => N, think, about, explainEval, perft, name, parse,
  corners: () => CORNERS.slice(), xsq: () => XSQ.slice(), board: () => { const b = []; for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) b.push(at(r * 8 + c)); return b; },
  WIN, INF,
};
}
