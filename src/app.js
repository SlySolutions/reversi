/* SlyReversi user interface. A Sly Solutions project (https://slysolutions.nl). No network requests, ever.
   This file holds what belongs to this game: its texts, its board, how a game runs, the hints that explain why, the
   coach, the evaluation bar and the analysis. Language, storage, theme, message, share link, sound, Worker, clock,
   hints and take-back come from the kit (SlyKit). */
(function () {
'use strict';
const K = SlyKit, $ = K.$, $$ = K.$$;
const E = SlyReversiEngine(), WIN = E.WIN;

/* ---------- Texts ---------- */
const T = {
nl: {
  title: 'SlyReversi: reversi tegen de computer, zonder dat er iets je browser verlaat',
  eyebrow: 'Reversi · privé · in je browser', h1: 'Reversi tegen de computer',
  intro: 'Zet een schijf zo dat je schijven van de ander insluit: die draaien om naar jouw kleur. Zes niveaus, hints die uitleggen waarom, een coach die waarschuwt bij een blunder en een analyse na afloop. Alles rekent in je eigen browser: geen account, geen cookies, niets wordt verstuurd.',
  boardLbl: 'Reversibord', cellE: '{c}: leeg', cellD: '{c}: donker', cellL: '{c}: licht', cellMv: '{c}: leeg, hier kun je zetten',
  undo: 'Terug', redo: 'Vooruit', hintBtn: 'Hint', showBtn: 'Zetten', first: 'Begin', last: 'Einde', pause: 'Pauze', resume: 'Verder', resign: 'Opgeven',
  paused: 'Gepauzeerd', newTitle: 'Nieuw spel', opp: 'Tegenstander', oppCpu: 'Computer', oppHuman: '2 spelers', oppDemo: 'Kijken',
  bSize: 'Bord', size8: 'Het gewone bord: 64 velden, 60 zetten.', size6: 'Klein bord om te leren: 36 velden, een potje van een paar minuten.',
  lv: [null, 'Schijf', 'Rand', 'Wig', 'Hoek', 'Stabiel', 'Tempo'],
  lvDesc: [null, 'Kijkt één zet vooruit en zet vaak zomaar ergens. Goed om de regels te leren.', 'Kijkt twee zetten vooruit, met flink wat toeval. Laat hoeken liggen.', 'Kijkt drie zetten vooruit en kent hoeken en randen. Speelt het einde precies uit.', 'Rekent een halve seconde per zet en het einde vanaf 10 lege velden exact.', 'Rekent anderhalve seconde per zet en het einde vanaf 12 lege velden exact.', 'Het sterkste niveau: vier seconden per zet, het einde vanaf 14 lege velden exact.'],
  color: 'Jouw kleur', dark: 'Donker', light: 'Licht', random: 'Willekeurig',
  clock: 'Klok', noClock: 'Geen klok', clkMin: '{n} min elk',
  newGame: 'Start nieuw spel', newSure: 'Zeker? Dit spel stopt', sure: 'Zeker?',
  hintTitle: 'Hint', hintHow: 'Hoeveel wil je prijsgeven?', hd1: 'Idee', hd2: 'Gebied', hd3: 'Het veld', hd4: 'Vergelijk',
  hintGo: 'Geef hint', hintHide: 'Verberg', hintBusy: 'Even rekenen', hintNone: 'Geen hint mogelijk in deze stand.', hintUsed: '{n} gebruikt',
  hintIdle: 'Schuif naar rechts voor meer. De hint blijft staan tot je zet.',
  hExact: 'Het einde is exact uitgerekend: met de beste zetten {r}.', exWin: 'win je met {n} schijven verschil', exDraw: 'wordt het gelijk', exLose: 'verlies je met {n} schijven verschil',
  hAhead: 'Je staat er goed voor.', hEven: 'De stand is ongeveer gelijk.', hBehind: 'Je staat achter: kies zetten die de ander weinig keus laten.',
  hCorner: 'Pak de hoek: een schijf in de hoek kan nooit meer worden omgedraaid, en vanaf daar worden ook de randen vast.',
  hDeny: 'Deze zet neemt de ander een hoek af die nu nog voor het grijpen ligt.',
  hAvoid: 'Blijf weg van {s}: naast een lege hoek geef je die hoek weg.',
  hMob: 'Beperk de ander: na de beste zet heeft die nog maar {b} zetten (nu {a}). Wie weinig keus heeft, moet slechte zetten doen.',
  hQuiet: 'Speel een stille zet: draai weinig om en blijf aan de binnenkant. Elke schijf aan de buitenkant van je groep geeft de ander nieuwe zetten.',
  hStab: 'Deze zet levert {n} vaste schijven op: die zijn tot het einde van jou.',
  hEdge: 'Een veilige randzet: de ander kan hem niet aanvallen.',
  hFew: 'Tel niet hoeveel schijven je omdraait: in het begin is minder vaak beter.',
  hArea: 'Kijk {a}.', areas: ['linksboven', 'rechtsboven', 'linksonder', 'rechtsonder'], hSq: 'De beste zet is <b>{s}</b>.',
  hTop: 'De beste zetten volgens de computer (in schijven; met = exact uitgerekend):',
  movesTitle: 'Zetten', moveCount: 'zet {n}', pass: 'pas', copyLink: 'Kopieer link naar deze stand', linkCopied: 'Link gekopieerd. Open hem waar je maar wilt.',
  linkNote: 'De link bevat het hele spel (zetten, bord, niveau, klok). Er wordt niets opgeslagen op een server.',
  shareRes: 'Deel uitslag', resCopied: 'Uitslag en link gekopieerd',
  shWon: 'Gewonnen van niveau {l} in SlyReversi, {s}.', shLost: 'Verloren van niveau {l} in SlyReversi, {s}.', shDraw: 'Gelijk tegen niveau {l} in SlyReversi, {s}.', sh2p: 'Een potje SlyReversi: {r}, {s}.',
  shSee: 'Bekijk het spel:', shBy: 'Een Sly Solutions-project',
  anBtn: 'Analyseer het spel', anBusy: 'Analyse: stand {a} van {b}', anYou: 'Jij', anAcc: '{f}% goede zetten · {b} blunders · {m} foutjes',
  anBest: 'Beste zet', anWorst: 'Duurste zet', anCost: 'kostte ongeveer {x} schijven', anBetter: 'beter was {m}', anNone: 'Geen echte fouten. Knap.',
  anGraph: 'Verloop van de stand (boven: donker staat voor)',
  rulesTitle: 'Spelregels',
  rules: ['Het bord begint met vier schijven in het midden, twee van elke kleur, gekruist. Donker begint.', 'Je zet een schijf op een leeg veld, zo dat je in een rechte lijn (recht of schuin) één of meer schijven van de ander insluit tussen je nieuwe schijf en een schijf van jezelf. Alle ingesloten schijven draaien om.', 'Een zet moet minstens één schijf omdraaien. Kun je niet zetten, dan pas je en is de ander weer aan de beurt.', 'Het spel is uit als geen van beiden nog kan zetten, meestal omdat het bord vol is. Wie dan de meeste schijven heeft, wint.'],
  tipsTitle: 'Drie tips om beter te spelen',
  tips: ['Hoeken zijn goud: een hoekschijf draait nooit meer om. Zet daarom liever niet op de velden naast een lege hoek.', 'Beweeglijkheid wint: laat de ander zo weinig mogelijk zetten over. Veel schijven hebben in het begin is vaak juist zwak.', 'Pariteit aan het einde: probeer de laatste zet in elk leeg gebied zelf te doen.'],
  optTitle: 'Opties', oShow: 'Laat zien waar je kunt zetten', oAnim: 'Laat het omdraaien zien', oEval: 'Evaluatiebalk', oCoach: 'Coach: waarschuw bij een blunder', oCoord: 'Coördinaten op het bord', oSound: 'Geluid',
  keys: 'Toetsen: <kbd>←</kbd> terug · <kbd>→</kbd> vooruit · <kbd>H</kbd> hint · <kbd>Z</kbd> zetten tonen. Op het bord: <kbd>Tab</kbd> en <kbd>Enter</kbd>.',
  statTitle: 'Jouw score', statW: 'gewonnen', statD: 'gelijk', statL: 'verloren', statReset: 'Wis score',
  you: 'Jij', cpu: 'Computer',
  toMoveYou: 'Jij bent aan zet', toMoveD: 'Donker is aan zet', toMoveL: 'Licht is aan zet', thinking: 'De computer denkt', viewing: 'Je kijkt terug: zet {n} van {m}',
  coaching: 'De coach kijkt mee', passD: 'Donker kon niet zetten en past', passL: 'Licht kon niet zetten en past',
  won: 'Je hebt gewonnen', lost: 'De computer wint', drawn: 'Gelijkspel', wonD: 'Donker wint', wonL: 'Licht wint',
  whyEnd: 'niemand kan meer zetten', whyTime: 'de tijd is op', whyResign: 'opgegeven',
  cTitle: 'Coach:', cGives: 'met deze zet kan de ander de hoek {c} pakken.', cX: 'je zet naast de lege hoek {c}; die geef je zo weg.', cMob: 'de ander krijgt er veel zetten bij ({a} in plaats van {b}).', cWin: 'je laat een gewonnen einde liggen.', cGen: 'dit kost ongeveer {x} schijven.',
  cBetter: 'Beter was <b>{m}</b>.', cBack: 'Neem terug', cGo: 'Speel door',
  loaded: 'Spel geladen uit de link', resumed: 'Je vorige spel staat klaar', perftBusy: 'perft loopt in de Worker...',
},
en: {
  title: 'SlyReversi: reversi against the computer, and nothing leaves your browser',
  eyebrow: 'Reversi · private · in your browser', h1: 'Reversi against the computer',
  intro: 'Place a disc so that you trap discs of the other colour: they turn over to yours. Six levels, hints that explain why, a coach that warns you of a blunder and an analysis after the game. Everything is worked out in your own browser: no account, no cookies, nothing is sent.',
  boardLbl: 'Reversi board', cellE: '{c}: empty', cellD: '{c}: dark', cellL: '{c}: light', cellMv: '{c}: empty, you can play here',
  undo: 'Back', redo: 'Forward', hintBtn: 'Hint', showBtn: 'Moves', first: 'Start', last: 'End', pause: 'Pause', resume: 'Resume', resign: 'Resign',
  paused: 'Paused', newTitle: 'New game', opp: 'Opponent', oppCpu: 'Computer', oppHuman: '2 players', oppDemo: 'Watch',
  bSize: 'Board', size8: 'The usual board: 64 squares, 60 moves.', size6: 'A small board to learn on: 36 squares, a game of a few minutes.',
  lv: [null, 'Disc', 'Edge', 'Wedge', 'Corner', 'Stable', 'Tempo'],
  lvDesc: [null, 'Looks one move ahead and often plays just anywhere. Good for learning the rules.', 'Looks two moves ahead, with a good deal of chance. Leaves corners lying around.', 'Looks three moves ahead and knows corners and edges. Plays the end exactly.', 'Thinks half a second per move and works out the end exactly from 10 empty squares.', 'Thinks a second and a half per move and works out the end exactly from 12 empty squares.', 'The strongest level: four seconds per move, the end worked out exactly from 14 empty squares.'],
  color: 'Your colour', dark: 'Dark', light: 'Light', random: 'Random',
  clock: 'Clock', noClock: 'No clock', clkMin: '{n} min each',
  newGame: 'Start new game', newSure: 'Sure? This game ends', sure: 'Sure?',
  hintTitle: 'Hint', hintHow: 'How much do you want to be told?', hd1: 'Idea', hd2: 'Area', hd3: 'The square', hd4: 'Compare',
  hintGo: 'Give hint', hintHide: 'Hide', hintBusy: 'Working it out', hintNone: 'No hint possible in this position.', hintUsed: '{n} used',
  hintIdle: 'Slide to the right for more. The hint stays until you move.',
  hExact: 'The end is worked out exactly: with the best moves {r}.', exWin: 'you win by {n} discs', exDraw: 'it is a draw', exLose: 'you lose by {n} discs',
  hAhead: 'You are doing well.', hEven: 'The game is about even.', hBehind: 'You are behind: choose moves that leave the other side little choice.',
  hCorner: 'Take the corner: a disc in a corner can never be turned again, and from there the edges become safe too.',
  hDeny: 'This move takes away a corner the other side could grab right now.',
  hAvoid: 'Stay away from {s}: next to an empty corner you give that corner away.',
  hMob: 'Limit the other side: after the best move they have only {b} moves (now {a}). Whoever has little choice must play bad moves.',
  hQuiet: 'Play a quiet move: turn few discs and stay on the inside. Every disc on the outside of your group gives the other side new moves.',
  hStab: 'This move gives you {n} stable discs: they stay yours until the end.',
  hEdge: 'A safe edge move: the other side cannot attack it.',
  hFew: 'Do not count how many discs you turn: early in the game, fewer is often better.',
  hArea: 'Look {a}.', areas: ['top left', 'top right', 'bottom left', 'bottom right'], hSq: 'The best move is <b>{s}</b>.',
  hTop: 'The best moves according to the computer (in discs; = means worked out exactly):',
  movesTitle: 'Moves', moveCount: 'move {n}', pass: 'pass', copyLink: 'Copy link to this position', linkCopied: 'Link copied. Open it anywhere you like.',
  linkNote: 'The link holds the whole game (moves, board, level, clock). Nothing is stored on a server.',
  shareRes: 'Share result', resCopied: 'Result and link copied',
  shWon: 'Won against level {l} in SlyReversi, {s}.', shLost: 'Lost against level {l} in SlyReversi, {s}.', shDraw: 'A draw against level {l} in SlyReversi, {s}.', sh2p: 'A game of SlyReversi: {r}, {s}.',
  shSee: 'See the game:', shBy: 'A Sly Solutions project',
  anBtn: 'Analyse the game', anBusy: 'Analysis: position {a} of {b}', anYou: 'You', anAcc: '{f}% good moves · {b} blunders · {m} mistakes',
  anBest: 'Best move', anWorst: 'Costliest move', anCost: 'cost about {x} discs', anBetter: 'better was {m}', anNone: 'No real mistakes. Well played.',
  anGraph: 'How the game went (up: dark is ahead)',
  rulesTitle: 'Rules',
  rules: ['The board starts with four discs in the middle, two of each colour, crossed. Dark moves first.', 'You place a disc on an empty square so that, in a straight line (across, down or diagonal), you trap one or more discs of the other colour between your new disc and one of your own. All trapped discs turn over.', 'A move must turn over at least one disc. If you cannot move, you pass and the other side plays again.', 'The game ends when neither side can move, usually because the board is full. Whoever has the most discs then wins.'],
  tipsTitle: 'Three tips to play better',
  tips: ['Corners are gold: a corner disc never turns. So avoid the squares next to an empty corner.', 'Mobility wins: leave the other side as few moves as possible. Having many discs early on is often a weakness.', 'Parity at the end: try to make the last move in every empty region yourself.'],
  optTitle: 'Options', oShow: 'Show where you can play', oAnim: 'Show the discs turning', oEval: 'Evaluation bar', oCoach: 'Coach: warn me of a blunder', oCoord: 'Coordinates on the board', oSound: 'Sound',
  keys: 'Keys: <kbd>←</kbd> back · <kbd>→</kbd> forward · <kbd>H</kbd> hint · <kbd>M</kbd> show moves. On the board: <kbd>Tab</kbd> and <kbd>Enter</kbd>.',
  statTitle: 'Your score', statW: 'won', statD: 'drawn', statL: 'lost', statReset: 'Clear score',
  you: 'You', cpu: 'Computer',
  toMoveYou: 'Your move', toMoveD: 'Dark to move', toMoveL: 'Light to move', thinking: 'The computer is thinking', viewing: 'Looking back: move {n} of {m}',
  coaching: 'The coach is watching', passD: 'Dark could not move and passes', passL: 'Light could not move and passes',
  won: 'You won', lost: 'The computer wins', drawn: 'A draw', wonD: 'Dark wins', wonL: 'Light wins',
  whyEnd: 'nobody can move', whyTime: 'out of time', whyResign: 'resigned',
  cTitle: 'Coach:', cGives: 'with this move the other side can take the corner {c}.', cX: 'you play next to the empty corner {c}; that gives it away.', cMob: 'the other side gets many more moves ({a} instead of {b}).', cWin: 'you let a won ending slip.', cGen: 'this costs about {x} discs.',
  cBetter: 'Better was <b>{m}</b>.', cBack: 'Take back', cGo: 'Play on',
  loaded: 'Game loaded from the link', resumed: 'Your previous game is ready', perftBusy: 'perft running in the Worker...',
},
};
/* Levels: depth, time per move (ms), noise on the score (100 = one disc), random moves, and from how many empty squares
   the end is worked out exactly */
const LEVELS = [null,
  { depth: 1, noise: 600, rand: 0.25 }, { depth: 2, noise: 250, rand: 0.06 }, { depth: 3, noise: 70, exact: 8 },
  { depth: 8, time: 500, exact: 10 }, { depth: 14, time: 1500, exact: 12 }, { depth: 60, time: 4000, exact: 14 }];
const CLOCKS = [0, 1, 3, 5, 10];               // minutes per player; 0 is no clock
const WHYS = ['end', 'time', 'resign'];

/* ---------- Settings and the kit parts ---------- */
const st = K.store('slyreversi_v1', { opp: 'cpu', size: 8, level: 3, color: 'd', clk: 0, sound: false, show: true, anim: true, evalbar: false, coach: true, coord: false, hd: 1, stats: {} });
const S = st.S;
if (!(S.level >= 1 && S.level <= 6)) S.level = 3;
if (['cpu', 'human', 'demo'].indexOf(S.opp) < 0) S.opp = 'cpu';
if (S.size !== 6) S.size = 8;
if (['d', 'l', 'r'].indexOf(S.color) < 0) S.color = 'd';
if (CLOCKS.indexOf(S.clk) < 0) S.clk = 0;
if (!(S.hd >= 1 && S.hd <= 4)) S.hd = 1;
if (!S.stats || Array.isArray(S.stats)) S.stats = {};
const t = K.i18n(T, () => S.lang);
const sfx = K.sound({ on: () => S.sound, sounds: { corner: { normal: [[523, 0, 0.08, 'triangle', 0.1], [784, 0.08, 0.14, 'triangle', 0.1]], nerd: [[659, 0, 0.05], [988, 0.06, 0.08]] } } });
const log = K.log('#term');
const eng = K.worker({
  make: SlyReversiEngine,
  run: function (E, q, info) {
    E.set(q.size, q.moves);
    if (q.perft) { const out = []; for (let d = 1; d <= q.perft; d++) { const t0 = Date.now(); out.push([d, E.perft(d), Date.now() - t0]); } return { perft: out }; }
    const o = Object.assign({}, q.o, { onInfo: r => info({ depth: r.depth, score: r.score, nodes: r.nodes, ms: r.ms, move: r.move, exact: !!r.exact }) });
    if (q.sync && o.time) o.time = Math.min(o.time, 600);
    const r = E.think(o);
    if (r && q.about) r.ab = (r.all || [{ m: r.move }]).map(x => E.about(x.m));
    return r;
  },
  onFallback: () => log('worker blocked, using main thread'),
});

/* ---------- Game ---------- */
let G = null, hist = null, thinking = false, seq = 0, ready = false, anim = null, animUntil = 0, coaching = false, pre = null, evalW = null, analysing = false;
function moves(n) { return hist.items.slice(1, (n == null ? hist.cur : n) + 1).map(x => x.m); }
function load() { E.set(G.size, moves()); }
function sideAt(i) { return i % 2 === 0 ? 1 : -1; }                // passes are kept as moves, so the sides alternate
function passNext(i) { const x = hist.items[i + 1]; return !!x && x.m === -1; }
function stopAt(i) { return (G.opp === 'human' || sideAt(i) === G.human) && !passNext(i); }
function cpuSide(s) { return G.opp === 'demo' || (G.opp === 'cpu' && s !== G.human); }
function cpuToMove() { return cpuSide(E.side()); }
function live() { return !hist.atEnd() || !G.over; }
function canMove() { return live() && !cpuToMove() && !thinking && !coaching && !clock.paused && !(G.opp === 'demo'); }
function key() { return G.size + ':' + moves().join('.'); }
function judge() {
  if (!E.over()) { G.over = null; return; }
  const c = E.count();
  G.over = { r: c.d > c.w ? 'd' : c.w > c.d ? 'l' : 'x', why: 'end' };
}
function stop() { seq++; eng.cancel(); thinking = false; analysing = false; }
function lvOf() { return Math.max(1, Math.min(6, G.level)); }
function scoreStr(c) { c = c || E.count(); return c.d + '-' + c.w; }

/* o describes a game from storage or from a link; without it a new game with the settings of the card */
function newGame(o) {
  o = o || {};
  stop(); closeCoach();
  const col = S.color === 'r' ? (Math.random() < 0.5 ? 'd' : 'l') : S.color;
  G = { size: o.size || S.size, opp: o.opp || S.opp, human: o.human || (col === 'd' ? 1 : -1), level: o.level || S.level, min: o.min != null ? o.min : S.clk, over: null, counted: !!o.counted, an: null };
  if (G.opp !== 'cpu') G.human = 1;
  const ms = G.min * 60000, ts = o.ts || [];
  const time = i => Array.isArray(ts[i]) && ts[i].length === 2 && ts[i].every(x => x >= 0 && x <= ms) ? ts[i].slice() : (o.k || [ms, ms]).slice();
  hist = K.history({ t: time(0) });
  E.set(G.size, []);
  for (const m of o.moves || []) { if (!E.play(m)) break; hist.push({ m, t: time(hist.cur + 1) }); }
  judge();
  if (o.over && WHYS.indexOf(o.over.why) > 0 && hist.last() === (o.moves || []).length) G.over = o.over;
  if (o.cur != null) hist.go(o.cur);
  clock.t = hist.at().t.slice(); clock.pause(false); load(); anim = null; evalW = null; pre = null;
  hints.reset(o.hints, o.seen);
  buildBoard(); render(); save(); next();
}
function pack() {
  if (hist.atEnd()) hist.at().t = clock.t.slice();
  return { size: G.size, opp: G.opp, human: G.human, level: G.level, min: G.min, moves: moves(hist.last()), ts: hist.items.map(x => x.t), cur: hist.cur, over: G.over, counted: G.counted, hints: hints.used, seen: hints.seen };
}
function save() { if (ready) st.save(pack()); }

function play(m, how) {
  if (!live() || E.legal().indexOf(m) < 0) return;
  const mover = E.side(), before = key(), wasAll = pre && pre.key === before ? pre : null;
  stop(); hints.clear(); closeCoach();
  const f = E.play(m);
  hist.push({ m, t: clock.t.slice() });
  let passed = 0;
  if (!E.over() && !E.legal().length) { E.play(-1); hist.push({ m: -1, t: clock.t.slice() }); passed = E.side() === 1 ? -1 : 1; }
  judge();
  anim = { s: m, f, to: mover };
  animUntil = performance.now() + (S.anim ? 360 + 70 * Math.max(0, ...f.map(q => dist(q, m) - 1)) : 0);
  if (G.over) { sfx(G.opp === 'cpu' && G.over.r !== 'x' && (G.over.r === 'd') === (G.human === 1) ? 'win' : 'end'); finish(); }
  else sfx(E.corners().indexOf(m) >= 0 ? 'corner' : f.length >= 5 ? 'cap' : 'move');
  log((mover === 1 ? 'dark ' : 'light ') + E.name(m) + ' turns ' + f.length + (passed ? ' · ' + (passed === 1 ? 'dark' : 'light') + ' passes' : '') + (G.over ? ' · end ' + scoreStr() : ''));
  if (passed && !G.over) K.toast(t(passed === 1 ? 'passD' : 'passL'));
  render(); save();
  if (how === 'human' && G.opp === 'cpu' && S.coach && !G.over && LEVELS[lvOf()]) coach(before, m, wasAll);
  else next();
}
function dist(a, b) { return Math.max(Math.abs((a >> 3) - (b >> 3)), Math.abs((a & 7) - (b & 7))); }
function finish() {
  if (G.opp !== 'cpu' || G.counted) return;
  G.counted = true;
  const k = G.size + '-' + G.level, a = Array.isArray(S.stats[k]) ? S.stats[k] : [0, 0, 0];
  a[G.over.r === 'x' ? 1 : (G.over.r === 'd') === (G.human === 1) ? 0 : 2]++; S.stats[k] = a;
}
function next() {
  if (!hist.atEnd() || G.over || clock.paused || coaching) { bgEval(); return; }
  if (cpuToMove()) cpuTurn(); else bgEval();
}
function cpuTurn() {
  const my = ++seq, t0 = performance.now(), L = LEVELS[lvOf()], e = E.count().e;
  thinking = true; renderStatus(); paint();
  let o;
  if (L.exact && e <= L.exact) o = { exact: L.exact, time: L.time || 3000 };
  else if (L.noise) o = { depth: L.depth, noise: L.noise, rand: L.rand };
  else if (hist.cur < 4 && G.size === 8) o = { depth: 5, noise: 40 };              // a little variety in the opening
  else o = { depth: L.depth, time: L.time, exact: L.exact };
  eng.ask({ size: G.size, moves: moves(), o }, r => {
    if (my !== seq || !r) { thinking = false; return; }
    log('level ' + lvOf() + ' · ' + E.name(r.move) + ' · score ' + fmt(r.score) + ' · depth ' + r.depth + (r.exact ? ' exact' : '') + ' · nodes ' + r.nodes + ' · ' + r.ms + ' ms' + (eng.inPage() ? ' · in page' : ' · worker'));
    if (!r.random && !L.noise) setEval(E.side() === 1 ? r.score : -r.score);
    const wait = Math.max(G.opp === 'demo' ? 700 : 420, animUntil - performance.now() + 150) - (performance.now() - t0);
    setTimeout(() => { if (my !== seq) return; thinking = false; play(r.move, 'cpu'); }, Math.max(0, wait));
  }, x => { if (K.theme.isNerd()) log('info depth ' + x.depth + ' score ' + fmt(x.score) + ' nodes ' + x.nodes + ' ' + x.ms + ' ms pv ' + E.name(x.move) + (x.exact ? ' exact' : '')); });
}
/* While you think: the computer looks at your position (for the evaluation bar and the coach) */
function bgEval() {
  if (G.over && hist.atEnd()) return;
  if (!S.evalbar && !(S.coach && G.opp === 'cpu')) return;
  if (!E.legal().length) return;
  const my = seq, k = key();
  eng.ask({ size: G.size, moves: moves(), o: { depth: 10, time: 600, exact: 12, all: true }, about: true }, r => {
    if (my !== seq || !r) return;
    sortAll(r); pre = { key: k, r };
    setEval(E.side() === 1 ? r.score : -r.score);
  });
}
function sortAll(r) { if (r.all) { const ab = r.ab; const idx = r.all.map((x, i) => i).sort((a, b) => r.all[b].s - r.all[a].s); r.all = idx.map(i => r.all[i]); if (ab) r.ab = idx.map(i => ab[i]); } }
function go(i) {
  if (hist.atEnd()) hist.at().t = clock.t.slice();
  stop(); hints.clear(); closeCoach();
  if (typeof i === 'function') i(); else hist.go(i);
  clock.t = hist.at().t.slice(); load(); anim = null; evalW = null; render(); save(); next();
}
const undo = () => go(() => hist.back(stopAt)), redo = () => go(() => hist.forward(stopAt));

/* ---------- Clock ---------- */
const clock = K.clock({
  side: () => G && G.min && !G.over && hist.atEnd() && hist.cur > 0 && !coaching ? (E.side() === 1 ? 0 : 1) : -1,
  onTick: drawClocks,
  onFlag: i => { stop(); closeCoach(); G.over = { r: i === 0 ? 'l' : 'd', why: 'time' }; sfx('end'); finish(); log('flag ' + (i === 0 ? 'dark' : 'light')); render(); save(); },
});
function drawClocks() {
  if (!G) return;
  const bot = G.opp === 'cpu' ? G.human : 1, run = clock.running() ? (E.side() === 1 ? 0 : 1) : -1;
  [['#barBot', bot], ['#barTop', -bot]].forEach(([id, s]) => {
    const el = $(id + ' .clk'), i = s === 1 ? 0 : 1; el.hidden = !G.min; if (!G.min) return;
    el.textContent = K.fmtClock(clock.t[i]); el.classList.toggle('act', run === i); el.classList.toggle('low', run === i && clock.t[i] < 10000);
  });
}

/* ---------- Hints: the kit keeps the state and the slider; here: what every step tells, and why ---------- */
function hintOk() { return canMove() && E.legal().length > 0; }
const hints = K.hints({
  range: '#rngHint', ticks: '#hintTicks',
  solve: done => {
    if (pre && pre.key === key() && pre.r.all && pre.r.ab) return done(pre.r);
    eng.ask({ size: G.size, moves: moves(), o: { depth: 10, time: 700, exact: 12, all: true }, about: true }, r => { if (r) sortAll(r); done(r); });
  },
  onLevel: n => { S.hd = n; save(); },
  onCount: () => save(),
  draw: h => {
    $('#hintUsed').textContent = h.used ? t('hintUsed', { n: h.used }) : '';
    $('#bHintOff').disabled = !h.data && !h.busy;
    const ln = s => '<div class="ln"><i></i><span>' + s + '</span></div>';
    let html = '';
    if (h.busy) html = t('hintBusy') + '<span class="think"></span>';
    else if (!h.data) html = '<p class="hint">' + t('hintIdle') + '</p>';
    else {
      const d = h.data, lv = h.level(), best = d.all[0];
      html = whyLines(d).map(ln).join('');
      if (lv >= 2) html += ln(t('hArea', { a: t('areas')[area(best.m)] }));
      if (lv >= 3) html += ln(t('hSq', { s: E.name(best.m) }));
      if (lv >= 4) html += '<p class="hint">' + t('hTop') + '</p>' + d.all.slice(0, 3).map((x, i) => '<div class="ln"><i></i><b>' + E.name(x.m) + '</b><small>' + fmt(x.s, true) + '</small></div>').join('');
    }
    $('#hintOut').innerHTML = html;
    const note = $('#hintNote'); note.hidden = !h.data && !h.busy; note.innerHTML = h.data || h.busy ? html : '';     // on a phone: under the buttons
    if (ready) paint();
  },
});
function area(s) { const h = G.size / 2; return ((s >> 3) >= h ? 2 : 0) + ((s & 7) >= h ? 1 : 0); }
/* The reasons, in words: the strongest first, at most three lines */
function whyLines(d) {
  const best = d.all[0], a = d.ab[0], out = [];
  if (best.s >= WIN || best.s <= -WIN || (d.exact && best.diff != null)) {
    const n = best.diff != null ? best.diff : Math.round((Math.abs(best.s) - WIN) / 100) * Math.sign(best.s);
    out.push(t('hExact', { r: n > 0 ? t('exWin', { n }) : n < 0 ? t('exLose', { n: -n }) : t('exDraw') }));
  } else out.push(t(best.s > 250 ? 'hAhead' : best.s < -250 ? 'hBehind' : 'hEven'));
  const bad = d.ab.filter(x => (x.xsq || x.csq || x.givesCorner.length) && !x.corner).map(x => E.name(x.s));
  if (a.corner) out.push(t('hCorner'));
  else if (a.takesCornerAway.length) out.push(t('hDeny'));
  else if (a.oppMob[1] < a.oppMob[0] && a.oppMob[1] <= Math.min(...d.ab.map(x => x.oppMob[1])) + 1) out.push(t('hMob', { a: a.oppMob[0], b: a.oppMob[1] }));
  else if (a.stab[1] - a.stab[0] >= 2) out.push(t('hStab', { n: a.stab[1] - a.stab[0] }));
  else if (a.flips <= 2 && a.front[1] <= a.front[0] + 1) out.push(t('hQuiet'));
  else if (a.edge && !a.csq) out.push(t('hEdge'));
  else out.push(t('hFew'));
  if (bad.length && bad.indexOf(E.name(best.m)) < 0 && !a.corner) out.push(t('hAvoid', { s: bad.slice(0, 3).join(', ') }));
  return out.slice(0, 3);
}
function askHint() { if (!hintOk()) { K.toast(t('hintNone')); return; } hints.ask(key()); }
function fmt(s, eq) {
  if (s == null) return '';
  if (s >= WIN || s <= -WIN) { const n = Math.round((Math.abs(s) - WIN) / 100) * Math.sign(s); return (eq ? '= ' : '=') + (n > 0 ? '+' : '') + n; }
  return (s > 0 ? '+' : '') + (s / 100).toFixed(1);
}

/* ---------- Coach: after your move, before the reply, compare it with the best move ---------- */
function closeCoach() { coaching = false; const el = $('#coach'); el.hidden = true; el.innerHTML = ''; }
function coach(before, m, known) {
  const my = seq; coaching = true; renderStatus();
  const verdict = r => {
    if (my !== seq || !r || !r.all) { coaching = false; renderStatus(); next(); return; }
    sortAll(r);
    const clip = v => Math.max(-3000, Math.min(3000, v));
    const best = r.all[0], i = r.all.findIndex(x => x.m === m), mine = r.all[i], ab = r.ab[i], bab = r.ab[0];
    const lostWin = best.s >= WIN && mine.s < WIN, loss = clip(best.s) - clip(mine.s);
    if (!lostWin && loss < 300) { coaching = false; renderStatus(); next(); return; }
    let why;
    const cn = q => E.name(q);
    if (ab.givesCorner.length) why = t('cGives', { c: cn(ab.givesCorner[0]) });
    else if (ab.xsq || ab.csq) why = t('cX', { c: cn(ab.nearCorner) });
    else if (lostWin) why = t('cWin');
    else if (ab.oppMob[1] - bab.oppMob[1] >= 4) why = t('cMob', { a: ab.oppMob[1], b: bab.oppMob[1] });
    else why = t('cGen', { x: (loss / 100).toFixed(1) });
    const el = $('#coach');
    el.innerHTML = '<p><b>' + t('cTitle') + '</b> ' + why + ' ' + t('cBetter', { m: E.name(best.m) }) + '</p><div class="row"><button type="button" class="btn primary" id="cBack">' + t('cBack') + '</button><button type="button" class="btn" id="cGo">' + t('cGo') + '</button></div>';
    el.hidden = false;
    $('#cBack').onclick = () => { closeCoach(); go(() => hist.back(stopAt)); };
    $('#cGo').onclick = () => { closeCoach(); renderStatus(); paint(); next(); };
    paint(m); renderStatus(); sfx('end');
  };
  if (known) return verdict(known.r);
  const ms = moves(); let n = ms.length - 1; if (ms[n] === -1) n--;                 // the position before your move
  eng.ask({ size: G.size, moves: ms.slice(0, n), o: { depth: 10, time: 500, exact: 12, all: true }, about: true }, verdict);
}

/* ---------- Analysis after the game ---------- */
function analyse() {
  if (!G.over || analysing) return;
  stop(); analysing = true;
  const my = seq, n = hist.last(), V = [], BM = [], out = $('#anOut'); let i = n + 1;
  const step = () => {
    if (my !== seq) { out.textContent = ''; return; }
    i--;
    if (i < 0) return fin();
    out.textContent = t('anBusy', { a: n - i, b: n });
    if (i < n && hist.items[i + 1].m === -1) { V[i] = -V[i + 1]; BM[i] = -1; return step(); }
    E.set(G.size, moves(i));
    const over = E.over(), c = E.count(), diff = (E.side() === 1 ? 1 : -1) * (c.d - c.w);
    load();
    if (over) { V[i] = diff > 0 ? WIN + diff * 100 : diff < 0 ? -WIN + diff * 100 : 0; BM[i] = -1; return step(); }
    eng.ask({ size: G.size, moves: moves(i), o: { depth: 8, time: 250, exact: 12 } }, r => {
      if (my !== seq) return;
      V[i] = r ? r.score : -V[i + 1]; BM[i] = r ? r.move : -1; step();
    });
  };
  const fin = () => {
    analysing = false;
    const clip = v => Math.max(-3000, Math.min(3000, v)), loss = [0];
    for (let k = 1; k <= n; k++) loss[k] = hist.items[k].m === -1 ? 0 : Math.max(0, clip(V[k - 1]) + clip(V[k]));
    const rows = (G.opp === 'cpu' ? [G.human] : [1, -1]).map(sd => {
      let worst = 0, best = 0, bg = -1e9, bl = 0, mi = 0, cnt = 0, okN = 0;
      for (let k = 1; k <= n; k++) {
        if (sideAt(k - 1) !== sd || hist.items[k].m === -1) continue;
        cnt++; if (loss[k] < 100) okN++; if (loss[k] >= 400) bl++; else if (loss[k] >= 150) mi++;
        if (loss[k] >= 100 && (!worst || loss[k] > loss[worst])) worst = k;
        const gain = -clip(V[k]) - (k >= 2 ? clip(V[k - 2]) : 0);     // how much better you stand than at your previous turn
        if (loss[k] <= 30 && gain > bg) { bg = gain; best = k; }
      }
      return { sd, best, worst, better: worst && BM[worst - 1] >= 0 && BM[worst - 1] !== hist.items[worst].m ? E.name(BM[worst - 1]) : '', bl, mi, acc: cnt ? Math.round(100 * okN / cnt) : 100 };
    });
    G.an = { loss, rows, V: V.map((v, k) => (sideAt(k) === 1 ? 1 : -1) * clip(v)) };
    renderMoves(); renderAnalysis();
  };
  step();
}
function plyLabel(k) { return Math.ceil(k / 2) + (sideAt(k - 1) === 1 ? '. ' : '... ') + E.name(hist.items[k].m); }
function renderAnalysis() {
  const out = $('#anOut'); $('#bAnalyse').hidden = !G.over || !hist.last();
  if (!G.an) { if (!analysing) out.textContent = ''; return; }
  const V = G.an.V, n = V.length - 1, W = 300, H = 70, x = k => (n ? k / n : 0) * W, y = v => H / 2 - v / 3000 * (H / 2 - 3);
  const graph = '<svg viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none" aria-hidden="true"><line x1="0" x2="' + W + '" y1="' + H / 2 + '" y2="' + H / 2 + '" stroke="var(--line)"/><polyline fill="none" stroke="var(--accent)" stroke-width="2" points="' + V.map((v, k) => x(k).toFixed(1) + ',' + y(v).toFixed(1)).join(' ') + '"/></svg>';
  out.innerHTML = '<small>' + t('anGraph') + '</small>' + graph + G.an.rows.map(r => '<div class="an"><b>' + (G.opp === 'cpu' ? t('anYou') : t(r.sd === 1 ? 'dark' : 'light')) + '</b>'
    + (r.best ? '<a data-i="' + r.best + '" href="#">' + t('anBest') + ': ' + plyLabel(r.best) + '</a>' : '')
    + (r.worst ? '<a data-i="' + r.worst + '" href="#">' + t('anWorst') + ': ' + plyLabel(r.worst) + (G.an.loss[r.worst] >= 400 ? '??' : '?') + ', ' + t('anCost', { x: (G.an.loss[r.worst] / 100).toFixed(1) }) + (r.better ? ', ' + t('anBetter', { m: r.better }) : '') + '</a>' : '<span>' + t('anNone') + '</span>')
    + '<small>' + t('anAcc', { f: r.acc, b: r.bl, m: r.mi }) + '</small></div>').join('');
}

/* ---------- Board ---------- */
const board = $('#board');
let cells = [];
function buildBoard() {
  board.style.setProperty('--n', G.size); board.innerHTML = ''; cells = [];
  for (let r = 0; r < G.size; r++) for (let c = 0; c < G.size; c++) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'cell'; b.dataset.s = r * 8 + c; b.setAttribute('role', 'gridcell');
    board.appendChild(b); cells.push(b);
  }
}
board.addEventListener('click', e => { const b = e.target.closest('.cell'); if (b && canMove()) play(+b.dataset.s, 'human'); });
function paint(badSq) {
  const ok = canMove(), legal = ok ? E.legal() : [], lastI = hist.cur > 0 && hist.at().m === -1 ? hist.cur - 1 : hist.cur, lastM = lastI > 0 ? hist.items[lastI].m : -1;
  const d = hints.data, lv = hints.level(), top = d && d.all ? d.all.slice(0, 3) : [];
  const a = anim; anim = null;
  cells.forEach(b => {
    const s = +b.dataset.s, v = E.at(s), r = s >> 3, c = s & 7;
    let html = v ? '<span class="disc ' + (v === 1 ? 'd' : 'l') + '"></span>' : '';
    if (S.coord) { if (r === G.size - 1) html += '<span class="co c">' + 'abcdefgh'[c] + '</span>'; if (c === 0) html += '<span class="co r">' + (r + 1) + '</span>'; }
    const ti = top.findIndex(x => x.m === s);
    if (d && lv >= 4 && ti >= 0) html += '<span class="lbl' + (ti === 0 ? ' b1' : '') + '">' + fmt(top[ti].s) + '</span>';
    if (b._h !== html || (a && (s === a.s || a.f.indexOf(s) >= 0))) { b.innerHTML = html; b._h = html; }
    const disc = b.firstChild;
    if (a && S.anim && disc && disc.classList && disc.classList.contains('disc')) {
      if (s === a.s) disc.classList.add('new');
      else if (a.f.indexOf(s) >= 0) { disc.classList.add(a.to === 1 ? 'tod' : 'tol'); disc.style.animationDelay = (dist(s, a.s) - 1) * 70 + 'ms'; }
    }
    const can = legal.indexOf(s) >= 0;
    b.classList.toggle('can', can); b.classList.toggle('mv', can && S.show);
    b.classList.toggle('last', s === lastM);
    b.classList.toggle('harea', !!d && lv === 2 && !v && top.length && area(s) === area(top[0].m));
    b.classList.toggle('hbest', !!d && lv === 3 && top.length && s === top[0].m);
    b.classList.toggle('bad', s === badSq);
    b.disabled = !can;
    b.tabIndex = can ? 0 : -1;
    const nm = E.name(s);
    b.setAttribute('aria-label', v ? t(v === 1 ? 'cellD' : 'cellL', { c: nm }) : t(can ? 'cellMv' : 'cellE', { c: nm }));
  });
  $('#bShow').setAttribute('aria-pressed', String(S.show)); $('#bShow').classList.toggle('on', S.show);
  if (K.theme.isNerd()) drawParts();
}
function resultText() {
  if (G.over.r === 'x') return t('drawn');
  if (G.opp !== 'cpu') return t(G.over.r === 'd' ? 'wonD' : 'wonL');
  return t((G.over.r === 'd') === (G.human === 1) ? 'won' : 'lost');
}
function renderStatus() {
  const end = hist.atEnd() && !!G.over, el = $('#status');
  el.classList.toggle('end', end); $('#bShare').hidden = !end;
  let s, sub = '';
  if (end) { s = resultText(); sub = scoreStr() + ' · ' + t('why' + G.over.why[0].toUpperCase() + G.over.why.slice(1)); }
  else if (clock.paused) s = t('paused');
  else if (thinking) s = t('thinking') + '<span class="think"></span>';
  else if (coaching) s = t('coaching') + '<span class="think"></span>';
  else {
    s = G.opp === 'cpu' && E.side() === G.human ? t('toMoveYou') + ' (' + t(G.human === 1 ? 'dark' : 'light').toLowerCase() + ')' : t(E.side() === 1 ? 'toMoveD' : 'toMoveL');
    if (!hist.atEnd()) sub = t('viewing', { n: hist.cur, m: hist.last() });
    else if (hist.cur > 0 && hist.at().m === -1) sub = t(E.side() === 1 ? 'passL' : 'passD');
  }
  $('#statusText').innerHTML = s; $('#statusSub').textContent = sub;
  $('#bUndo').disabled = !hist.canBack(); $('#bRedo').disabled = !hist.canForward();
  $('#bFirst').disabled = !hist.canBack(); $('#bLast').disabled = !hist.canForward();
  $('#bHint').disabled = $('#bHint2').disabled = !hintOk();
  $('#bResign').disabled = !!G.over || G.opp === 'demo' || hist.last() === 0;
  $('#bPause').disabled = !!G.over;
  $('#bPause').querySelector('i').textContent = t(clock.paused ? 'resume' : 'pause');
  $('#veil').hidden = !clock.paused;
}
function renderBars() {
  const bot = G.opp === 'cpu' ? G.human : 1, c = E.count();
  [['#barBot', bot], ['#barTop', -bot]].forEach(([id, s]) => {
    $(id + ' .dot').className = 'dot ' + (s === 1 ? 'd' : 'l');
    const lv = ' <small>· ' + t('lv')[lvOf()] + '</small>';
    $(id + ' .who').innerHTML = G.opp === 'human' ? t(s === 1 ? 'dark' : 'light') : G.opp === 'demo' ? t('cpu') + ' ' + t(s === 1 ? 'dark' : 'light').toLowerCase() + lv : s === G.human ? t('you') : t('cpu') + lv;
    $(id + ' .cap').textContent = s === 1 ? c.d : c.w;
    $(id).classList.toggle('turn', !G.over && hist.atEnd() && E.side() === s);
  });
  drawClocks();
}
function renderMoves() {
  const it = hist.items, out = [];
  for (let k = 1; k < it.length; k += 2) {
    out.push('<span class="n">' + Math.ceil(k / 2) + '.</span>');
    for (const j of [k, k + 1]) {
      if (j >= it.length) { out.push('<span></span>'); continue; }
      const q = G.an ? G.an.loss[j] : 0;
      out.push('<span class="m' + (j === hist.cur ? ' cur' : j > hist.cur ? ' fut' : '') + (q >= 400 ? ' q2' : q >= 150 ? ' q1' : '') + '" data-i="' + j + '">' + (it[j].m === -1 ? t('pass') : E.name(it[j].m)) + '</span>');
    }
  }
  const el = $('#moves'); el.innerHTML = out.join(''); const cur = el.querySelector('.cur');
  if (cur) { const top = cur.offsetTop - el.offsetTop; if (top < el.scrollTop || top > el.scrollTop + el.clientHeight - 24) el.scrollTop = top - el.clientHeight / 2; }   // only the list scrolls, never the page
  $('#moveCount').textContent = hist.last() ? t('moveCount', { n: hist.cur }) : '';
}
function renderStats() {
  const k = S.size + '-' + S.level, a = Array.isArray(S.stats[k]) ? S.stats[k] : [0, 0, 0];
  $('#statLv').textContent = t('lv')[S.level] + ' · ' + S.size + '×' + S.size;
  $('#stat').innerHTML = ['statW', 'statD', 'statL'].map((x, i) => '<div><b>' + a[i] + '</b><span>' + t(x) + '</span></div>').join('');
}
function setEval(w) { evalW = w; drawEval(); }
function drawEval() {
  const el = $('#evalbar'); el.hidden = !S.evalbar; if (!S.evalbar || !G) return;
  el.classList.toggle('flip', G.opp === 'cpu' && G.human === -1);
  let w = evalW;
  if (G.over && hist.atEnd()) { const c = E.count(); w = c.d > c.w ? WIN + (c.d - c.w) * 100 : c.w > c.d ? -WIN - (c.w - c.d) * 100 : 0; }
  const pct = w == null ? 50 : w >= WIN ? 100 : w <= -WIN ? 0 : 50 + 50 * Math.tanh(w / 900);
  el.firstChild.style.height = pct + '%'; el.lastChild.textContent = w == null ? '' : fmt(w);
}
function drawParts() {
  const x = E.explainEval(), f = x.f, v = x.v;
  const row = (k, a, b) => (k + '          ').slice(0, 10) + String(a).padStart(3) + ' : ' + String(b).padEnd(3) + (v[k] != null ? String(v[k]).padStart(6) : '');
  $('#parts').textContent = ['side      ' + (E.side() === 1 ? 'dark' : 'light') + ' to move · empty ' + f.e, row('mob', f.mob[0], f.mob[1]), row('front', f.front[0], f.front[1]), row('corner', f.corner[0], f.corner[1]),
    row('x', f.x[0], f.x[1]), row('c', f.c[0], f.c[1]), row('stab', f.stab[0], f.stab[1]), row('edge', f.edge[0], f.edge[1]), row('disc', f.disc[0], f.disc[1]), 'par       ' + (f.e & 1 ? 'odd' : 'even') + String(v.par).padStart(10), 'total     ' + String(x.s).padStart(15)].join('\n');
}
function render() { paint(); renderBars(); renderStatus(); renderMoves(); renderStats(); drawEval(); renderAnalysis(); }

/* ---------- Settings card ---------- */
const segOpp = K.seg('#segOpp', v => { S.opp = v; renderSettings(); save(); });
const segSize = K.seg('#segSize', v => { S.size = +v; renderSettings(); renderStats(); save(); });
const segColor = K.seg('#segColor', v => { S.color = v; renderSettings(); save(); });
function lvPic(i) {
  let s = '<svg class="pic" viewBox="0 0 30 30" aria-hidden="true">';
  for (let k = 0; k < 6; k++) { const x = 4 + (k % 3) * 9, y = 7 + Math.floor(k / 3) * 9; s += '<circle cx="' + (x + 3.5) + '" cy="' + (y + 3.5) + '" r="3.4" fill="' + (k < i ? 'var(--accent)' : 'none') + '" stroke="var(--text-2)" stroke-width="1"/>'; }
  return s + '</svg>';
}
function renderSettings() {
  segOpp.draw(S.opp); segSize.draw(S.size); segColor.draw(S.color);
  $('#fldColor').hidden = S.opp !== 'cpu'; $('#lvWrap').hidden = S.opp === 'human';
  $('#levels').innerHTML = [1, 2, 3, 4, 5, 6].map(i => '<button type="button" class="lv" data-lv="' + i + '" aria-pressed="' + (i === S.level) + '">' + lvPic(i) + '<span>' + t('lv')[i] + '</span></button>').join('');
  $('#lvName').textContent = S.opp !== 'human' ? t('lv')[S.level] : ''; $('#lvDesc').textContent = t('lvDesc')[S.level];
  $('#sizeNote').textContent = t(S.size === 6 ? 'size6' : 'size8');
  $('#selClock').innerHTML = CLOCKS.map(c => '<option value="' + c + '"' + (c === S.clk ? ' selected' : '') + '>' + (c === 0 ? t('noClock') : t('clkMin', { n: c })) + '</option>').join('');
  ['show', 'anim', 'coach', 'coord', 'sound'].forEach(k => { $('#o' + k[0].toUpperCase() + k.slice(1)).checked = S[k]; });
  $('#oEval').checked = S.evalbar;
  $('#rules').innerHTML = t('rules').map(x => '<li>' + x + '</li>').join('');
  $('#tips').innerHTML = t('tips').map(x => '<li>' + x + '</li>').join('');
}
function applyLang() { t.apply(); renderSettings(); if (ready) { hints.draw(); render(); } }

/* ---------- Sharing: the whole game in the part of the link after # ---------- */
function shareUrl(res) {
  const n = res ? hist.last() : hist.cur, c = n === hist.cur && hist.atEnd() ? clock.t : hist.items[n].t;
  return K.share.url({
    m: moves(n).map(E.name).join(''),
    o: G.opp === 'cpu' ? 'c' + G.level + (G.human === 1 ? 'd' : 'l') : G.opp === 'demo' ? 'w' + G.level : 'h',
    s: G.size === 6 ? 6 : '', t: G.min || '', k: G.min ? Math.round(c[0] / 1000) + '-' + Math.round(c[1] / 1000) : '',
    r: res && G.over ? G.over.why + '.' + G.over.r : '',
  });
}
function fromShare(p) {
  if (!p || (!p.has('m') && !p.has('o'))) return null;
  const m = p.get('m') || '', o = p.get('o') || 'c3d', size = p.get('s') === '6' ? 6 : 8;
  if (!/^([a-h][1-8]|--){0,80}$/.test(m)) return null;
  const list = (m.match(/.{2}/g) || []).map(x => x === '--' ? -1 : 'abcdefgh'.indexOf(x[0]) < size && +x[1] <= size ? (+x[1] - 1) * 8 + 'abcdefgh'.indexOf(x[0]) : null);
  if (list.some(x => x == null)) return null;
  const min = CLOCKS.indexOf(+p.get('t')) > 0 ? +p.get('t') : 0, k = (p.get('k') || '').split('-').map(Number), rr = (p.get('r') || '').split('.');
  const g = { size, opp: o[0] === 'h' ? 'human' : o[0] === 'w' ? 'demo' : 'cpu', level: +o[1] >= 1 && +o[1] <= 6 ? +o[1] : 3, human: o[2] === 'l' ? -1 : 1, min, moves: list };
  if (min && k.length === 2 && k.every(x => x >= 0 && x <= min * 60)) g.k = [k[0] * 1000, k[1] * 1000];
  if (rr.length === 2 && WHYS.indexOf(rr[0]) >= 0 && ['d', 'l', 'x'].indexOf(rr[1]) >= 0) { g.over = { why: rr[0], r: rr[1] }; g.counted = true; }
  return g;
}
function openShared(g) { S.opp = g.opp; S.size = g.size; if (g.opp !== 'human') S.level = g.level; if (g.opp === 'cpu') S.color = g.human === 1 ? 'd' : 'l'; S.clk = g.min; renderSettings(); newGame(g); K.share.clear(); }
function shareResult() {
  if (!G.over) return;
  const v = { l: t('lv')[G.level], r: resultText(), s: scoreStr() };
  const line = G.opp !== 'cpu' ? t('sh2p', v) : G.over.r === 'x' ? t('shDraw', v) : (G.over.r === 'd') === (G.human === 1) ? t('shWon', v) : t('shLost', v);
  K.share.send({ title: 'SlyReversi', text: line + ' ' + t('shSee'), url: shareUrl(true), by: t('shBy'), copied: t('resCopied') });
}

/* ---------- Controls ---------- */
$('#bUndo').onclick = undo; $('#bRedo').onclick = redo;
$('#bFirst').onclick = () => go(0); $('#bLast').onclick = () => go(hist.last());
$('#bHint').onclick = $('#bHint2').onclick = askHint;
$('#bHintOff').onclick = () => hints.clear();
const toggleShow = () => { S.show = !S.show; renderSettings(); paint(); save(); };
$('#bShow').onclick = toggleShow;
$('#bPause').onclick = () => { if (G.over) return; if (clock.paused) { clock.pause(false); renderStatus(); paint(); next(); } else { stop(); clock.pause(true); render(); } };
const running = () => hist.last() > 0 && !G.over;
K.twoStep($('#bStart'), () => t('newGame'), () => t('newSure'), () => newGame(), running);
K.twoStep($('#bResign'), () => t('resign'), () => t('sure'), () => {
  if (G.over || G.opp === 'demo') return;
  stop(); closeCoach();
  const loser = G.opp === 'cpu' ? G.human : E.side();
  if (!hist.atEnd()) { hist.items.length = hist.cur + 1; }
  G.over = { r: loser === 1 ? 'l' : 'd', why: 'resign' }; sfx('end'); finish(); render(); save();
});
$('#levels').onclick = e => { const b = e.target.closest('.lv'); if (!b) return; S.level = +b.dataset.lv; renderSettings(); renderStats(); save(); };
$('#selClock').onchange = e => { S.clk = +e.target.value; save(); };
$('#oShow').onchange = e => { S.show = e.target.checked; paint(); save(); };
$('#oAnim').onchange = e => { S.anim = e.target.checked; save(); };
$('#oEval').onchange = e => { S.evalbar = e.target.checked; drawEval(); save(); if (S.evalbar) next(); };
$('#oCoach').onchange = e => { S.coach = e.target.checked; save(); };
$('#oCoord').onchange = e => { S.coord = e.target.checked; paint(); save(); };
$('#oSound').onchange = e => { S.sound = e.target.checked; save(); if (S.sound) sfx('move'); };
$('#bLink').onclick = () => K.copy(shareUrl(), t('linkCopied'));
$('#bShare').onclick = shareResult;
$('#bAnalyse').onclick = analyse;
$('#bStatReset').onclick = () => { S.stats = {}; renderStats(); save(); };
$('#moves').onclick = e => { const b = e.target.closest('.m'); if (b) go(+b.dataset.i); };
$('#anOut').onclick = e => { const a = e.target.closest('a[data-i]'); if (a) { e.preventDefault(); go(+a.dataset.i); } };
$('#bPerft').onclick = () => {
  if (thinking) return;
  log(t('perftBusy'));
  eng.ask({ size: G.size, moves: [], perft: G.size === 8 ? 8 : 9 }, r => { r.perft.forEach(([d, n, ms]) => log('perft(' + d + ') = ' + n + '  ' + ms + ' ms')); next(); });
};
document.addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
  if (e.key === 'ArrowLeft') { e.preventDefault(); undo(); } else if (e.key === 'ArrowRight') { e.preventDefault(); redo(); }
  else if (e.key === 'h' || e.key === 'H') askHint();
  else if ('zZmM'.indexOf(e.key) >= 0) toggleShow();
});
K.langButtons(lang => { S.lang = lang; applyLang(); save(); });
K.theme.init(() => render());
K.autosave(save);
K.update();
K.share.onLink(p => { const g = fromShare(p); if (g) { openShared(g); K.toast(t('loaded')); } });

/* ---------- Start ---------- */
hints.setLevel(S.hd);
applyLang();
log('SlyReversi engine ready · bitboards in two 32-bit halves · own code, no libraries · kit ' + K.version);
log('net: no requests to others · CSP default-src \'none\' · storage: localStorage only');
let msg = '';
const shared = fromShare(K.share.read());
ready = true;
if (shared) { openShared(shared); msg = 'loaded'; }
else if (st.game && Array.isArray(st.game.moves)) { try { newGame(st.game); if (hist.last() > 0) msg = 'resumed'; } catch (e) { newGame(); } }
else newGame();
if (msg) K.toast(t(msg));
window.SlyReversiDebug = { E, S, get G() { return G; }, get hist() { return hist; }, clock, hints, play, shareUrl, newGame, analyse, eng, get thinking() { return thinking; }, get coaching() { return coaching; }, get pre() { return pre; } };
})();
