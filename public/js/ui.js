import { SITE, jd, msOf, sunFrom, moonFrom, transit, moonPhase, altitude, separation, obliquity, sun, moon } from './astro.js';
import { pageOf } from './plates.js';
import { lineAt, SUN, LAST, FIRST } from './story.js';
const $ = s => document.querySelector(s), MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const loc = j => new Date(msOf(j) + SITE.tz * 36e5), YEAR = 365.2422;
export const dateOf = j => { const d = loc(j), y = d.getUTCFullYear(); return `${d.getUTCDate()} ${MON[d.getUTCMonth()]} ${y > 0 ? y : 1 - y + ' BC'}`; };
export const timeOf = j => { const d = loc(j), h = d.getUTCHours(), m = d.getUTCMinutes(); return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
const sentence = s => { const t = s.toLowerCase().replace(/(^|[.:?] )([a-z])/g, (m, a, b) => a + b.toUpperCase()).replace('says: both', 'says: both'); return t; };
export const caption = f => { const [, a, b] = lineAt(Math.max(FIRST, Math.min(LAST, Math.round(f)))); return sentence(`${a} ${b}`); };
const base = j => { const d = loc(j); let y = d.getUTCFullYear(); const f = yy => jd(Date.UTC(yy, 11, 21, 19)); if (f(y) > j) y--; return f(y); };

export function makeUI(api) {
  const { S } = api, yc = $('#year'), g = yc.getContext('2d'), panel = $('#panel'); let W = 0, H = 0, dpr = 1, dragging = false, lastText = '', lastDraw = 0;
  const xOf = d => 10 + d / YEAR * (W - 20), yOf = dec => H - 17 - (dec + 23.44) / 46.88 * (H - 27);
  const decs = Array.from({ length: 366 }, (_, d) => sun(jd(Date.UTC(2026, 11, 21, 19)) + d).dec);
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = yc.clientWidth; H = yc.clientHeight; yc.width = W * dpr; yc.height = H * dpr; };
  function drawYear() {
    const b = base(S.j), at = Math.min(YEAR, S.j - b); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    g.font = '13px Garamond,Georgia,serif'; g.textAlign = 'center'; let cum = 11; const L = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    for (let m = 0; m < 12; m++) { const x = xOf(cum); g.fillStyle = '#b7a58344'; g.fillRect(x, H - 15, 1, 4); g.fillStyle = '#b7a583'; g.fillText(W > 620 ? MON[m].slice(0, 3) : MON[m][0], xOf(cum + L[m] / 2), H - 3); cum += L[m]; }
    const step = W > 700 ? 1 : 3; for (let d = 0; d <= 365; d += step) { const near = Math.abs(d - at); g.fillStyle = d <= at ? '#e9b45c' : '#b7a58377'; const r = near < 9 ? 1.1 + (9 - near) * .12 : 1.1; g.beginPath(); g.arc(xOf(d), yOf(decs[d]), r, 0, 7); g.fill(); }
    const x = xOf(at), y = yOf(S.sun ? S.sun.dec : 0); const gr = g.createRadialGradient(x, y, 1, x, y, 15); gr.addColorStop(0, '#ffe3a8'); gr.addColorStop(.28, '#e9b45ccc'); gr.addColorStop(1, '#e9b45c00'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill();
    if (S.body === 'moon') { g.fillStyle = '#cfdcff'; g.beginPath(); g.arc(x, yOf(Math.max(-28, Math.min(28, S.moon.dec))), 4, 0, 7); g.fill(); }
    yc.setAttribute('aria-valuenow', Math.round(at)); yc.setAttribute('aria-valuetext', dateOf(S.j));
  }
  const pick = e => { const r = yc.getBoundingClientRect(), d = Math.max(0, Math.min(364.9, (e.clientX - r.left - 10) / (W - 20) * YEAR)); api.scrub(base(S.j) + d); };
  yc.addEventListener('pointerdown', e => { yc.setPointerCapture(e.pointerId); dragging = true; pick(e); if (S.view === 'out' || S.view === 'skin') api.look('floor'); });
  yc.addEventListener('pointermove', e => dragging && pick(e)); for (const k of ['pointerup', 'pointercancel']) yc.addEventListener(k, () => { if (dragging) { dragging = false; api.noonOn(S.j); } });
  yc.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 7, PageDown: -7 }[e.key]; if (k) { e.preventDefault(); api.noonOn(S.j + k); } });
  $('#now').onclick = () => api.live(); $('#day').onclick = () => S.mode === 'day' ? api.stop() : api.day(); $('#read').onclick = () => S.mode === 'year' ? api.stop() : api.year();
  document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { S.free = false; api.look(b.dataset.view); });
  addEventListener('keydown', e => { if (e.target.matches('input,select,textarea')) return; if (e.key === 'Escape') close(); if (e.key === 'h') document.body.classList.toggle('calm'); });

  // ---- panels
  let open = null; const close = () => { panel.hidden = true; if (S.obl) { api.tilt(0); api.noonOn(S.j); } api.shift(); if (open) document.querySelector(`[data-panel=${open}]`)?.setAttribute('aria-pressed', false); open = null; };
  const show = (name, html) => { panel.innerHTML = `<button class="x" aria-label="Close">✕</button>${html}`; panel.hidden = false; panel.scrollTop = 0; api.shift(); panel.querySelector('.x').onclick = close; };
  document.querySelectorAll('[data-panel]').forEach(b => { b.setAttribute('aria-pressed', false); b.onclick = () => { const n = b.dataset.panel; if (open === n) return close(); close(); open = n; b.setAttribute('aria-pressed', true); PANELS[n](); }; });
  let nights = null, ecl = null;
  function moonNights() { // the moon on the meridian, in the dark, outside the sun's range
    if (nights) return nights; const list = [], from = jd(Date.now()); for (let j = from; j < from + 365.25 * 19 && list.length < 400; j += 1.03505) { const t = transit(j, moonFrom), m = moonFrom(t), p = pageOf(m.dec); if (Math.abs(p) > SUN + .7 && Math.abs(p) < LAST + 1.2 && altitude(sunFrom(t)) < -9 && moonPhase(t).lit > .4) list.push({ t, p, lit: moonPhase(t).lit }); }
    return nights = list;
  }
  function eclipses() {
    if (ecl) return ecl; const list = [], from = jd(Date.now()); let j = from; const el = x => ((moon(x).lon - sun(x).lon + 540) % 360) - 180;
    for (let i = 0; i < 500 && list.length < 8; i++) { for (let k = 0; k < 5; k++) j -= el(j) / 12.19; if (Math.abs(moon(j).dec - sun(j).dec) < 2.2) { let best = 9, bt = j; for (let t = j - .16; t < j + .16; t += .002) { const s = sunFrom(t), m = moonFrom(t), d = separation(s, m) / (s.sd + m.sd); if (altitude(s) > 12 && Math.abs(s.H) < 62 && d < best) { best = d; bt = t; } } if (best < .92 && j > from) { const s = sunFrom(bt), m = moonFrom(bt); list.push({ t: bt, cover: Math.min(1, (s.sd + m.sd - separation(s, m)) / (2 * s.sd)) }); } } j += 29.53; }
    return ecl = list;
  }
  const PANELS = {
    moon() {
      show('moon', '<h2>The moon’s pages</h2><p>Working out the moon…</p>'); setTimeout(() => {
        const l = moonNights(), hi = l.filter(n => n.p > 0), lo = l.filter(n => n.p < 0), gap = l.findIndex((n, i) => i && n.t - l[i - 1].t > 900), last = gap > 0 ? l[gap - 1] : l.at(-1), back = gap > 0 ? l[gap] : null;
        const pickOf = a => a.slice(0, 40).sort((x, y) => Math.abs(y.p) - Math.abs(x.p)).slice(0, 3).sort((x, y) => x.t - y.t), row = n => `<li><button data-t="${n.t}">${dateOf(n.t)}, ${timeOf(n.t)}. ${n.lit > .97 ? 'Full moon' : Math.round(n.lit * 100) + '% moon'}</button></li>`;
        show('moon', `<h2>The moon’s pages</h2><p>The moon reads too. It wanders through the book out of order, and every patch of light on the floor is a small picture of it: a half moon writes in half moons.</p>
        <p>It also swings a little wider than the sun can. The book has twelve pages past each end that no sunlight will ever touch.</p>
        <p><b>Before the beginning</b></p><ul>${pickOf(lo).map(row).join('')}</ul><p><b>After the end</b></p><ul>${pickOf(hi).map(row).join('')}</ul>
        ${back ? `<p>The moon’s swing narrows and widens over 18.6 years. These pages go dark after ${dateOf(last.t)}, and nobody can read them again until ${dateOf(back.t)}.</p><ul>${row(back)}</ul>` : ''}<small>A real reader would need clear skies and ten minutes for their eyes to adjust. Moonlight here is shown far brighter than it is.</small>`);
        panel.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = +b.dataset.t; if (S.view !== 'floor' && S.view !== 'light') api.look('floor'); api.run(t - 9 / 1440, t, 8, 'moon'); });
      }, 40);
    },
    crescent() {
      show('crescent', '<h2>Crescents</h2><p>Looking for eclipses…</p>'); setTimeout(() => {
        const l = eclipses(); show('crescent', `<h2>Crescents</h2><p>Each patch of light on the floor is not the shape of a hole. It is a picture of the sun, the way a pinhole camera makes one. It is only round because the sun is.</p><p>So when the moon crosses the sun, the whole floor turns to crescents. These are the next eclipses this roof will see:</p>
        <ul>${l.map(e => `<li><button data-t="${e.t}">${dateOf(e.t)}, ${timeOf(e.t)}. ${e.cover > .995 ? 'Nearly all' : Math.round(e.cover * 100) + '%'} of the sun’s width covered</button></li>`).join('')}</ul><small>Times are worked out for this building and are good to about a minute. Choose one to go and look closely.</small>`);
        panel.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const t = +b.dataset.t; api.close(); api.at(t, 'sun'); requestAnimationFrame(() => requestAnimationFrame(() => { api.look('close'); api.run(t - .012, t, 10, 'sun'); })); });
      }, 40);
    },
    long() {
      show('long', `<h2>The long view</h2><p>The earth’s tilt is slowly shrinking, so the sun’s highest noon gets a little lower each century. The building doesn’t move. The book loses its ends.</p><label>Year<b id="ly"></b><input id="lr" type="range" min="-8000" max="12000" step="50" value="2027"></label><p id="lt"></p><small>Tilt after Laskar (1986). It turns round again in about ten thousand years.</small>`);
      const r = $('#lr'), up = () => { const y = +r.value, e = obliquity((y - 2000) / 100), p = pageOf(e); $('#ly').textContent = ' ' + (y > 0 ? y : 1 - y + ' BC'); S.mode = 'still'; S.noon = true; api.noonOn(jd(Date.UTC(2027, 5, 21, 19))); S.noon = true; api.tilt(e); const lost = SUN - p; $('#lt').textContent = `Tilt ${e.toFixed(2)}°. ` + (lost > .35 ? `At midsummer the sun now stops ${lost.toFixed(1)} pages short of the last one.` : lost < -.35 ? `At midsummer the sun climbed ${(-lost).toFixed(1)} pages past the end, into the part we now call the moon’s.` : 'The sun reaches the last page, just as the roof was drilled for.'); };
      r.oninput = up; up();
    },
    how() {
      show('how', `<h2>How it works</h2><p>The roof is two sheets of steel, half a metre apart. The outer one has 10,240 holes, one for each dot of a picture 160 dots wide. The inner one has ${api.holes.toLocaleString("en")}.</p>
      <p>Light only gets in where a hole above and a hole below line up with the sun. At noon each outer hole sees one spot on the inner sheet, and that spot moves as the sun climbs through the year. Drill it or leave it: that is how you write one dot of one page.</p>
      <p>The roof is tilted to match its latitude, so at noon nothing leaks from one page into another. At any other hour the holes read scraps of each other’s pages, and you get stars.</p>
      <p>From December to June the sun climbs, and the story runs one way. Then it sinks through the same heights, and every page comes back in reverse. So the story had to be written to work in both directions.</p>
      <p>The house and the aeroplane are the same planks. Their lengths never change.</p>
      <small>The sun, moon and stars are where they really are over the desert near Yuma, Arizona, the sunniest place on record. The building doesn’t exist, but it could. <a href="https://github.com/ramblinjan/wheels-up">Source, plans and build log</a>.</small>`);
    },
    async make() { show('make', '<h2>Make one</h2><p>Getting the tools out…</p>'); const m = await import('./workshop.js'); if (open === 'make') m.workshop(panel, api, close); },
  };
  api.close = close;
  function note() {
    const m = (S.noon ? 0 : S.src.H / 15 * 60), mins = Math.round(Math.abs(m));
    if (S.obl) return ''; if (S.body === 'moon') return S.alt < 2 ? '' : mins < 3 ? 'The moon is reading' : mins < 100 ? `The moon ${m < 0 ? 'reads in' : 'read'} ${mins} min${m < 0 ? '' : ' ago'}` : 'Moonlight';
    if (S.sep < S.sun.sd + S.moon.sd && S.sunAlt > 0) return 'The moon is crossing the sun';
    if (S.noon || mins < 2) { const b = base(S.j), up = S.j - b < 182.5; return `Noon. Page ${Math.max(1, Math.min(89, Math.round(S.page) + SUN + 1))} of 89, read ${up ? 'forwards' : 'backwards'}`; }
    const n = api.noonOf(S.j), next = n > S.j ? n : api.noonOf(S.j + 1), d = Math.round((next - S.j) * 1440); return `Next page in ${d >= 60 ? Math.floor(d / 60) + ' h ' : ''}${d % 60} min`;
  }
  function frame() {
    const now = performance.now(); if (now - lastDraw < 60) return; lastDraw = now;
    if (!W || yc.clientWidth !== W) size(); drawYear();
    $('#date').textContent = S.obl ? 'Midsummer noon' : dateOf(S.j); $('#clock').textContent = S.obl ? '' : (S.noon ? 'noon by the sun, ' + timeOf(api.noonOf(S.j)) : timeOf(S.j)) + ' in Yuma'; $('#note').textContent = note();
    const clear = S.body && S.alt > 5 && (S.noon || Math.abs(S.src.H) < .42) && Math.abs(S.page) < LAST + .6, text = clear ? caption(S.page) : ''; if (text !== lastText) { lastText = text; $('#line').textContent = text; }
    $('#now').setAttribute('aria-pressed', S.mode === 'live'); $('#day').textContent = S.mode === 'day' ? 'Stop' : 'Watch a day'; $('#read').textContent = S.mode === 'year' ? 'Stop' : 'Read the year';
  }
  return { size, frame, view(n) { document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', b.dataset.view === n)); } };
}
