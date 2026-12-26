/* Big notes: a simple original beat laid over the song's sections, with a line that crosses each note.
   Loads after index.html's own script and uses its clock, loop, click and timing. */
{
const SECTIONS = [['Intro', 10, 'rest'], ['Verse', 8, 'verse'], ['Chorus', 8, 'chorus'], ['Interlude', 4, 'verse'], ['Verse 2', 16, 'verse'], ['Chorus', 16, 'chorus'], ['Middle', 16, 'ride'], ['Break', 8, 'rest'], ['Build', 8, 'build'], ['Chorus', 8, 'chorus'], ['Outro', 8, 'verse'], ['Ending', 4, 'end']];
/* eight half-beats to a bar: h hi-hat, r ride, c crash, s snare, k kick */
const BEATS = {
  verse: ['hk', 'h', 'hs', 'h', 'hk', 'h', 'hs', 'h'],
  chorus: ['hk', 'h', 'hs', 'hk', 'hk', 'h', 'hs', 'h'],
  ride: ['rk', 'r', 'rs', 'r', 'rk', 'r', 'rs', 'r'],
  build: ['hk', '', 'hk', '', 'hk', '', 'hk', '']
};
const PART = [];
SECTIONS.forEach(([name, len, kind], s) => {
  for (let i = 0; i < len; i++) {
    let hits = null;
    if (kind === 'end') hits = i ? null : ['ck', '', '', '', '', '', '', ''];
    else if (kind !== 'rest') {
      hits = [...BEATS[kind]];
      if (i === 0) hits[0] = 'ck';
      if (i === len - 1 && len > 4) hits.splice(4, 4, 's', 's', 's', 's');
    }
    PART.push({ name, i, len, hits, next: (SECTIONS[s + 1] || [''])[0] });
  }
});

const X0 = 42, STEP = 43.5, Y = { c: 46, h: 62, r: 78, s: 102, k: 134 };
const bar = (n, b) => {
  const p = PART[n], x = X0 + b * 8 * STEP;
  let o = `<path d="M${x + 8 * STEP - 17} 78v64"/>`;
  if (p.i === 0) o += `<text x="${x - 14}" y="22">${p.name}</text>`;
  if (!p.hits) return o + `<rect x="${x + 135}" y="94" width="44" height="9"/>`;
  const on = p.hits.map((h, j) => h ? j : -1).filter(j => j >= 0);
  for (const j of on) {
    const cx = x + j * STEP, ys = [...p.hits[j]].map(c => Y[c]), long = on.length === 1;
    for (const c of p.hits[j]) {
      if (c === 's' || c === 'k') o += `<ellipse cx="${cx}" cy="${Y[c]}" rx="11" ry="8" transform="rotate(-20 ${cx} ${Y[c]})"${long ? ' fill="none"' : ''}/>`;
      else o += `<path class="x" d="M${cx - 9} ${Y[c] - 8}l18 16m0-16l-18 16"/>`;
      if (c === 'c') o += `<path d="M${cx - 17} 46h34"/>`;
    }
    if (!long) o += `<path d="M${cx + 10} ${Math.max(...ys)}V34"/>`;
  }
  for (const j of [0, 4]) if (p.hits[j + 1]) o += `<path class="beam" d="M${x + j * STEP + 9} 36h${3 * STEP + 2}"/>`;
  return o;
};
const line = l => l * 2 < PART.length ? `<svg viewBox="0 0 740 158">${[78, 94, 110, 126, 142].map(y => `<path d="M8 ${y}h724"/>`).join('')}${bar(l * 2, 0)}${bar(l * 2 + 1, 1)}</svg>` : '';

document.head.insertAdjacentHTML('beforeend', `<style>
#views{display:flex;gap:8px;padding:0 16px 12px}#views button{flex:1;font-weight:600}
#notes{background:#fff;color:#1c1214;padding:8px 0;max-width:960px;margin:auto}
#notes>div{position:relative}#n0{background:#fdeef0}#n1,#n2{opacity:.6}
#notes svg{display:block;width:100%;fill:#1c1214;stroke:#1c1214;stroke-width:2}
#notes .x{stroke-width:4;fill:none}#notes .beam{stroke-width:9}#notes text{font:600 26px Barlow,sans-serif;stroke:none;fill:#b3001f}
#cross{position:absolute;top:0;bottom:0;width:4px;margin-left:-2px;background:var(--tick);border-radius:2px}
#key{display:flex;flex-wrap:wrap;gap:2px 16px;padding:10px 16px 0;font-size:14px;color:var(--soft)}#key p{margin:0;width:100%}
@media(orientation:landscape) and (max-height:500px){#views{padding-top:6px}#notes{max-width:640px}#n2{display:none}}
</style>`);
$('stage').insertAdjacentHTML('beforebegin', `<div id="views"><button id="vNotes">Big notes</button><button id="vSheet">Original sheet</button></div>
<div id="notes" role="img" aria-label="Drum notes for the current bars"><div><div id="n0"></div><i id="cross"></i></div><div id="n1"></div><div id="n2"></div></div>`);
$('where').insertAdjacentHTML('afterend', `<div id="key"><span>Low dot: kick</span><span>Middle dot: snare</span><span>x above the lines: hi-hat</span><span>x on the top line: ride</span><span>Highest x: crash</span><p>A simple beat written to fit this song, not the exact part on the record.</p></div>`);

let view = 'notes', shown = -1;
try { view = localStorage.getItem('over-my-head-view') || view; } catch {}
const offRow = $('off').closest('.set');
function setView(v) {
  view = v; shown = -1; lastLine = -1; lastBeat = '';
  try { localStorage.setItem('over-my-head-view', v); } catch {}
  const n = v === 'notes';
  $('stage').hidden = offRow.hidden = n; $('notes').hidden = $('key').hidden = !n;
  $('vNotes').setAttribute('aria-pressed', n); $('vSheet').setAttribute('aria-pressed', !n);
  if (!ready()) return;
  if (n) sheet.p.pauseVideo();
  else { sheet.seek(now() + D.off); if (!playing()) sheet.p.pauseVideo(); }
}
$('vNotes').onclick = () => setView('notes');
$('vSheet').onclick = () => setView('sheet');

/* the sheet video stays still while the big notes are showing */
const hook = setInterval(() => {
  if (!sheet || !sheet.ok) return;
  clearInterval(hook);
  const play = sheet.p.playVideo.bind(sheet.p), go = sheet.seek;
  sheet.p.playVideo = () => { if (view === 'sheet') play(); };
  sheet.seek = t => { if (view === 'sheet') go(t); };
}, 50);

const drawSheet = draw, stepSheet = step;
draw = function () {
  if (view === 'sheet') return drawSheet();
  requestAnimationFrame(draw);
  if (shown < 0) show(0);
  if (!ready()) return;
  let t = now();
  if (loop.b !== null && playing() && t >= loop.b) { seek(loop.a); t = loop.a; }
  $('clock').textContent = mmss(t);
  const p = timeBar(t + D.lat), i = clamp(Math.floor(p), 0, PART.length - 1), u = clamp(p - i, 0, 1), q = PART[i];
  if (i >> 1 !== shown) show(i >> 1);
  $('cross').style.left = (X0 + ((i % 2) + u) * 8 * STEP) / 7.4 + '%';
  const live = p >= 0 && p < PART.length, left = q.len - q.i;
  $('pos').textContent = p < 0 ? 'Get ready' : !live ? 'The end' : left <= 2 && q.next ? `${q.next} in ${left}` : `${q.name}, ${q.i + 1} of ${q.len}`;
  const b = live ? Math.min(3, Math.floor(u * 4)) : -1;
  if (i + ':' + b === lastBeat) return;
  lastBeat = i + ':' + b;
  [...$('dots').children].forEach((e, k) => e.classList.toggle('on', k === b));
  if (clickOn && playing() && b >= 0) tock(b === 0);
};
function show(l) { shown = l; for (let k = 0; k < 3; k++) $('n' + k).innerHTML = line(l + k); }
step = function (d) {
  if (view === 'sheet') return stepSheet(d);
  const p = timeBar(now() + D.lat) + .05, l = Math.floor(p / 2);
  const to = d > 0 ? l + 1 : p - l * 2 > .8 ? l : l - 1;
  if (to < 0) seek(0); else if (to * 2 < PART.length) seek(Math.max(0, barTime(to * 2) - D.lat));
};
setView(view);
}
