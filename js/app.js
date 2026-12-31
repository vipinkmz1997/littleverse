import { loadData, EVIDENCE } from './data.js';
import * as store from './store.js';
import { SLOTS, TEEN, iso, parseISO, ageMonths, devMonths, ageText, stageFor, buildDay, freeze, swap, setPick, choicesFor, weekDates, levelOffset, progression, interestTrends } from './engine.js';

{
// ---------- Basics ----------
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const tidy = v => String(v ?? '').replace(/\s*\((?:REF-[A-Z0-9-]+(?:,\s*)?)+\)/g, m => { const ids = m.match(/REF-[A-Z0-9-]+/g) || []; const pubs = [...new Set(ids.map(i => (D?.ref?.[i]?.publisher || '').replace(/\s*\(.*\)/, '')).filter(Boolean))]; return pubs.length ? ` (${pubs.join(', ')})` : ''; }).replace(/\s*\((LV-[A-Z0-9-]+)\)/g, (m, id) => D?.act?.[id] ? ` (see “${D.act[id].name}”)` : '');
const esc = v => tidy(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const TABS = [['today', 'Today'], ['food', 'Food'], ['explore', 'Explore'], ['me', 'Child']];
let D, S, view = 'today', date = iso(new Date()), explore = { tab: 'acts', q: '', group: '', all: false }, bookSkip = 0, page = null, pathCat = null;
const child = () => S.children.find(c => c.id === S.active) || S.children[0];
const catName = id => D.cat[id]?.name || id;
const slotOf = cat => SLOTS.find(s => s.cats.includes(cat)) || SLOTS[0];
const persist = () => store.save();
const short = (t, n = 90) => { t = tidy(t); return t.length > n ? t.slice(0, t.lastIndexOf(' ', n)) + '…' : t; };
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2400); }

// ---------- Pictures (inline SVG, so everything works offline) ----------
const COLOR = { move: '#ff7a66', think: '#4f7df5', create: '#b46be0', words: '#21a99c', connect: '#f0709a', life: '#f2a93b', play: '#3aa877', food: '#f2a93b' };
const P = {
  move: '<circle cx="24" cy="10" r="5"/><path d="M24 16l-6 12 6 4-2 10M24 16l7 8 7-3M18 28l-8 3" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none" stroke="currentColor"/>',
  think: '<path d="M24 6a12 12 0 0 0-7 22c1 1 2 3 2 5h10c0-2 1-4 2-5A12 12 0 0 0 24 6z"/><rect x="19" y="36" width="10" height="4" rx="2"/><rect x="20" y="41" width="8" height="3" rx="1.5"/>',
  create: '<path d="M24 6C13 6 6 14 6 23c0 8 7 13 13 11 3-1 2 4 6 4 10 0 17-7 17-16S35 6 24 6z"/><circle cx="16" cy="20" r="3" fill="#fff"/><circle cx="24" cy="14" r="3" fill="#fff"/><circle cx="32" cy="20" r="3" fill="#fff"/>',
  words: '<path d="M6 10c6-2 12-1 17 3v27c-5-4-11-5-17-3zM42 10c-6-2-12-1-17 3v27c5-4 11-5 17-3z"/>',
  connect: '<path d="M24 41S6 30 6 18a9 9 0 0 1 18-3 9 9 0 0 1 18 3c0 12-18 23-18 23z"/>',
  life: '<path d="M8 22L24 8l16 14v18H8z"/><rect x="20" y="28" width="8" height="12" fill="#fff"/>',
  play: '<path d="M24 4l14 14-14 14L10 18z"/><path d="M24 32c-2 4 2 6 0 10" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>',
  food: '<path d="M6 22h36a18 18 0 0 1-36 0z"/><path d="M15 16c0-4 4-4 4-8M24 16c0-4 4-4 4-8M33 16c0-4 4-4 4-8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>',
  today: '<circle cx="24" cy="24" r="9"/><path d="M24 4v6M24 38v6M4 24h6M38 24h6M10 10l4 4M34 34l4 4M38 10l-4 4M14 34l-4 4" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>',
  explore: '<circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="4"/><path d="M31 17l-4 10-10 4 4-10z"/>',
  me: '<circle cx="24" cy="16" r="9"/><path d="M7 42c2-10 9-14 17-14s15 4 17 14z"/>',
  check: '<path d="M10 25l9 9 19-19" stroke="currentColor" stroke-width="6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  book: '<rect x="10" y="6" width="28" height="36" rx="3"/><rect x="15" y="12" width="18" height="4" rx="2" fill="#fff"/>',
  question: '<circle cx="24" cy="24" r="19"/><path d="M18 18a6 6 0 1 1 9 5c-2 1-3 2-3 5" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="24" cy="35" r="2.5" fill="#fff"/>',
  shield: '<path d="M24 4l16 6v12c0 10-7 18-16 22C15 40 8 32 8 22V10z"/>',
  chart: '<rect x="8" y="26" width="7" height="14" rx="2"/><rect x="20" y="16" width="7" height="24" rx="2"/><rect x="32" y="8" width="7" height="32" rx="2"/>',
  star: '<path d="M24 5l6 12 13 2-9 9 2 13-12-6-12 6 2-13-9-9 13-2z"/>',
  clock: '<circle cx="24" cy="24" r="18" fill="none" stroke="currentColor" stroke-width="4"/><path d="M24 13v12l8 5" stroke="currentColor" stroke-width="4" fill="none" stroke-linecap="round"/>',
  gear: '<circle cx="24" cy="24" r="7" fill="#fff"/><path d="M21 4h6l1 6 5 2 5-4 4 4-4 5 2 5 6 1v6l-6 1-2 5 4 5-4 4-5-4-5 2-1 6h-6l-1-6-5-2-5 4-4-4 4-5-2-5-6-1v-6l6-1 2-5-4-5 4-4 5 4 5-2z"/>',
  egg: '<ellipse cx="24" cy="26" rx="13" ry="16" fill="#fff" stroke="currentColor" stroke-width="3"/><circle cx="24" cy="29" r="6"/>',
  roti: '<circle cx="24" cy="24" r="17"/><circle cx="17" cy="19" r="2" fill="#fff" opacity=".6"/><circle cx="29" cy="27" r="2.5" fill="#fff" opacity=".6"/><circle cx="22" cy="31" r="1.5" fill="#fff" opacity=".6"/>',
  idli: '<ellipse cx="16" cy="28" rx="10" ry="7" fill="#fff" stroke="currentColor" stroke-width="3"/><ellipse cx="32" cy="24" rx="10" ry="7" fill="#fff" stroke="currentColor" stroke-width="3"/>',
  fruit: '<circle cx="24" cy="27" r="14"/><path d="M24 13c0-4 2-7 6-8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M25 11c4-4 9-3 10 0-4 3-8 2-10 0z" fill="#3aa877"/>',
  cup: '<path d="M10 12h28l-4 30H14z"/><rect x="12" y="14" width="24" height="5" fill="#fff" opacity=".5"/>',
  sandwich: '<path d="M6 30L24 10l18 20z"/><rect x="6" y="30" width="36" height="7" rx="2"/>',
  plate: '<circle cx="24" cy="26" r="17" fill="#fff" stroke="currentColor" stroke-width="3"/><path d="M24 26V9a17 17 0 0 1 17 17z"/><circle cx="17" cy="31" r="5"/>',
};
const ico = (k, color = 'currentColor', size = 24, cls = '') => `<svg class="ico ${cls}" width="${size}" height="${size}" viewBox="0 0 48 48" fill="${color}" style="color:${color}" aria-hidden="true">${P[k] || P.star}</svg>`;
const FOODCOL = { roti: '#d9a066', idli: '#c9a13b', egg: '#f2a93b', fruit: '#ef7d3c', cup: '#6aa6e8', sandwich: '#d9a066', plate: '#3aa877', food: '#f2a93b' };
const foodIcon = n => /egg|omelette|bhurji/i.test(n) ? 'egg' : /idli|dosa|uttapam|dhokla/i.test(n) ? 'idli' : /roti|paratha|cheela|chapati/i.test(n) ? 'roti' : /fruit|banana|papaya|chikoo/i.test(n) ? 'fruit' : /milk|curd|lassi|buttermilk/i.test(n) ? 'cup' : /sandwich|toast|roll/i.test(n) ? 'sandwich' : /rice|pulao|dal|rajma|chole|sambar/i.test(n) ? 'plate' : 'food';
const avatar = (c, size = 40) => { const hue = [...(c?.name || '?')].reduce((h, ch) => h + ch.charCodeAt(0), 0) % 360; return `<span class="avatar" style="width:${size}px;height:${size}px;background:hsl(${hue} 70% 62%);font-size:${size * 0.45}px">${esc((c?.name || '?').trim()[0]?.toUpperCase())}</span>`; };
const PLANET = `<svg class="planet" viewBox="0 0 320 220" role="img" aria-label="A small planet with a tree and a house">
<g fill="#fff">${[[20, 30, 2], [70, 14, 1.5], [300, 40, 2], [270, 190, 1.5], [40, 180, 1.5], [150, 12, 1.2], [250, 90, 1.2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
<circle cx="268" cy="44" r="18" fill="#ffc94a"/><circle cx="276" cy="38" r="16" fill="var(--sky)"/>
<ellipse cx="160" cy="132" rx="128" ry="26" fill="none" stroke="#ff7a66" stroke-width="7"/><circle cx="160" cy="120" r="72" fill="#ffc94a"/>
<path d="M98 150a72 72 0 0 0 124 0c-30 12-94 12-124 0z" fill="#f2a93b"/><path d="M32 132a128 26 0 0 0 256 0" fill="none" stroke="#ff7a66" stroke-width="7"/>
<rect x="128" y="70" width="6" height="26" rx="2" fill="#7a4a2a"/><circle cx="131" cy="62" r="18" fill="#3aa877"/><circle cx="120" cy="70" r="11" fill="#2f9165"/>
<rect x="164" y="80" width="30" height="22" rx="3" fill="#fff"/><path d="M160 82l19-16 19 16z" fill="#ff7a66"/><rect x="175" y="90" width="8" height="12" fill="#24307a"/></svg>`;
const ring = (done, total, size = 84) => { const r = 34, c = 2 * Math.PI * r, f = total ? done / total : 0; return `<svg class="ring" width="${size}" height="${size}" viewBox="0 0 84 84" role="img" aria-label="${done} of ${total} done"><circle cx="42" cy="42" r="${r}" fill="none" stroke="rgb(255 255 255/.2)" stroke-width="9"/><circle cx="42" cy="42" r="${r}" fill="none" stroke="#ffc94a" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - f)}" transform="rotate(-90 42 42)" class="ringfill"/><text x="42" y="48" text-anchor="middle" font-size="20" font-weight="800" fill="#fff">${done}/${total}</text></svg>`; };
const FACES = [[1, 'Not keen', '<circle cx="24" cy="24" r="20" fill="#ffd9d0"/><circle cx="17" cy="20" r="2.5" fill="#18203f"/><circle cx="31" cy="20" r="2.5" fill="#18203f"/><path d="M16 33c5-4 11-4 16 0" stroke="#18203f" stroke-width="3" fill="none" stroke-linecap="round"/>'],
  [2, 'Okay', '<circle cx="24" cy="24" r="20" fill="#fff0c2"/><circle cx="17" cy="20" r="2.5" fill="#18203f"/><circle cx="31" cy="20" r="2.5" fill="#18203f"/><path d="M16 31h16" stroke="#18203f" stroke-width="3" stroke-linecap="round"/>'],
  [3, 'Loved it', '<circle cx="24" cy="24" r="20" fill="#cdeedd"/><circle cx="17" cy="20" r="2.5" fill="#18203f"/><circle cx="31" cy="20" r="2.5" fill="#18203f"/><path d="M15 28c5 7 13 7 18 0" stroke="#18203f" stroke-width="3" fill="none" stroke-linecap="round"/>']];

// ---------- Shell ----------
function shell() {
  const c = child();
  $('#top').innerHTML = `<div class="bar"><div class="brand"><svg viewBox="0 0 40 40" width="30" height="30" aria-hidden="true"><ellipse cx="20" cy="22" rx="17" ry="5" fill="none" stroke="#ff7a66" stroke-width="3"/><circle cx="20" cy="20" r="10" fill="#ffc94a"/><path d="M3 22a17 5 0 0 0 34 0" fill="none" stroke="#ff7a66" stroke-width="3"/></svg>LittleVerse</div>
  ${c ? `<button class="who" id="who" aria-label="Switch child">${avatar(c, 32)}<span>${esc(c.name)}</span></button>` : ''}</div>`;
  $('#tabs').hidden = !S.children.length;
  $('#tabs').innerHTML = TABS.map(([id, t]) => `<a href="#${id}" ${id === view ? 'aria-current="page"' : ''}>${ico(id, 'currentColor', 26)}<span>${t}</span></a>`).join('');
  $('#who') && ($('#who').onclick = switcher);
}
function switcher() {
  sheet(`<h2>Who are we planning for?</h2><div class="list">${S.children.map(k => `<button class="row-btn" data-k="${esc(k.id)}">${avatar(k)}<span><b>${esc(k.name)}</b><br><span class="meta">${esc(ageText(Math.max(0, ageMonths(k, iso(new Date())))))}</span></span>${k.id === child().id ? ico('check', 'var(--coral)') : ''}</button>`).join('')}
  <button class="row-btn" data-k="+"><span class="avatar plus">+</span><b>Add a child</b></button></div>`, (s, close) => s.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { close(); if (b.dataset.k === '+') onboard(); else { S.active = b.dataset.k; persist(); render(); } }));
}

function render() {
  shell();
  if (!D.ok) { $('#main').innerHTML = `<div class="wrap empty"><h2>The curriculum didn't load</h2><p>Open LittleVerse from its own web address.</p></div>`; return; }
  if (!S.children.length) return welcome();
  ({ today, food, explore: exploreView, me }[view] || today)();
}
function refresh() { if (page) page.draw(); else render(); }

// ---------- Welcome and onboarding ----------
function welcome() {
  $('#main').innerHTML = `<div class="hero welcome"><div class="wrap">${PLANET}<h1>Little steps,<br>every day</h1><p>A simple daily plan for your child, from age 1 to 18. Works offline.</p><button class="primary big" id="start">Get started</button></div></div>
  <div class="wrap features">${[['today', 'A few short steps each day'], ['food', 'What to eat, all day'], ['shield', 'Safe, no labels, no pressure']].map(([k, t]) => `<div class="feat">${ico(k, COLOR[k] || 'var(--coral)', 40)}<span>${t}</span></div>`).join('')}</div>`;
  $('#start').onclick = () => onboard();
}
function onboard(edit) {
  const k = edit ? { ...edit } : { name: '', birth: '', interests: [], diet: 'e', minutes: 0, fullAttention: true };
  let step = 0;
  const steps = [
    () => `<h2>What's your child's name?</h2><input id="cn" value="${esc(k.name)}" placeholder="Name or nickname" autocomplete="off">`,
    () => `<h2>When was ${esc(k.name || 'your child')} born?</h2><input id="cb" type="month" aria-label="Month and year of birth" value="${esc(k.birth ? k.birth.slice(0, 7) : '')}" max="${iso(new Date()).slice(0, 7)}"><label for="cp" class="small">Born early? Weeks early (optional)</label><input id="cp" type="number" min="0" max="16" inputmode="numeric" value="${k.pretermWeeks || ''}" placeholder="0">`,
    () => `<h2>What does ${esc(k.name)} enjoy?</h2><p class="meta">Pick any. You can change this later.</p><div class="pick">${SLOTS.map(s => `<button class="tile" data-slot="${s.id}" aria-pressed="${s.cats.some(c => k.interests.includes(c))}">${ico(s.id, COLOR[s.id], 36)}<span>${s.label}</span></button>`).join('')}</div>`,
    () => `<h2>What does your family eat?</h2><div class="pick">${[['v', 'Vegetarian', 'roti'], ['e', 'Veg + eggs', 'egg'], ['n', 'Everything', 'plate']].map(([v, t, i]) => `<button class="tile" data-diet="${v}" aria-pressed="${k.diet === v}">${ico(i, COLOR.food, 36)}<span>${t}</span></button>`).join('')}</div>`,
  ];
  sheet('<div id="ob"></div>', (s, close) => {
    const draw = () => {
      s.querySelector('#ob').innerHTML = `<div class="dots">${steps.map((_, i) => `<i class="${i === step ? 'on' : i < step ? 'past' : ''}"></i>`).join('')}</div>${steps[step]()}<p id="err" class="sup s4" hidden></p>
      <div class="row end">${step ? '<button class="ghost" id="bk">Back</button>' : '<button class="ghost" data-close>Cancel</button>'}<button class="primary" id="nx">${step === steps.length - 1 ? (edit ? 'Save' : 'Start') : 'Next'}</button></div>${edit && step === 0 ? '<button class="link danger" id="del">Remove this child</button>' : ''}`;
      s.querySelector('input')?.focus();
      s.querySelectorAll('[data-slot]').forEach(b => b.onclick = () => { b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); });
      s.querySelectorAll('[data-diet]').forEach(b => b.onclick = () => { s.querySelectorAll('[data-diet]').forEach(x => x.setAttribute('aria-pressed', x === b)); k.diet = b.dataset.diet; });
      s.querySelector('#bk') && (s.querySelector('#bk').onclick = () => { step--; draw(); });
      s.querySelector('#del') && (s.querySelector('#del').onclick = e => {
        if (!e.target.dataset.sure) { e.target.dataset.sure = 1; e.target.textContent = `Tap again to remove ${k.name} and all their history`; return; }
        S.children = S.children.filter(x => x.id !== k.id); S.logs = S.logs.filter(l => l.child !== k.id); S.books = S.books.filter(l => l.child !== k.id); delete S.marks[k.id];
        S.active = S.children[0]?.id || null; persist(); close(); $('#page')?.remove(); page = null; go('today');
      });
      s.querySelector('#nx').onclick = () => {
        const err = s.querySelector('#err');
        if (step === 0) { k.name = s.querySelector('#cn').value.trim(); if (!k.name) { err.hidden = false; err.textContent = 'Please add a name.'; return; } }
        if (step === 1) { const b = s.querySelector('#cb').value; if (!/^\d{4}-\d{2}$/.test(b)) { err.hidden = false; err.textContent = 'Please pick the month and year.'; return; } k.birth = b + '-01'; k.pretermWeeks = Math.max(0, Math.min(16, +s.querySelector('#cp').value || 0)); }
        if (step === 2) { const picked = [...s.querySelectorAll('[data-slot][aria-pressed=true]')].map(x => x.dataset.slot); k.interests = SLOTS.filter(sl => picked.includes(sl.id)).flatMap(sl => sl.cats.slice(0, 3)); }
        if (step < steps.length - 1) { step++; draw(); return; }
        if (edit) Object.assign(S.children.find(x => x.id === edit.id), k); else { k.id = store.uid(); S.children.push(k); }
        S.active = k.id; persist(); close(); if (!edit) { date = iso(new Date()); go('today'); } else refresh();
      };
    };
    draw();
  });
}

// ---------- Today: a short list of steps, one at a time ----------
function today() {
  const c = child(), plan = buildDay(D, S, c, date, { frozen: true });
  if (!plan) { $('#main').innerHTML = `<div class="hero"><div class="wrap"><h1>Hello, ${esc(c.name)}</h1><p>LittleVerse starts at age one. Until then: hold, talk, sing and play every day.</p></div></div>`; return; }
  if (date === iso(new Date())) { freeze(S, c, plan); persist(); }
  const st = plan.stage, teen = TEEN(st.id), sIdx = D.stages.indexOf(st);
  const doneSet = new Set(S.logs.filter(l => l.child === c.id && l.date === date).map(l => l.act || 'cat:' + l.cat));
  const skipped = new Set(S.skipped?.[plan.key] || []);
  let steps = plan.items.map(i => ({ ...i, key: i.a ? i.a.id : 'cat:' + i.cat }));
  if (plan.busy || plan.rest) steps = (D.planning?.minimum_plan || []).map((t, n) => ({ mini: true, text: t, key: 'mini:' + n }));
  const isDone = s => s.mini ? (S.mini?.[plan.key] || []).includes(s.key) : doneSet.has(s.key);
  const current = steps.find(s => !s.mini && !isDone(s) && !skipped.has(s.key));
  const done = steps.filter(isDone).length;
  const dates = weekDates(date), now = iso(new Date());
  const meal = nextMeal(c, st);
  $('#main').innerHTML = `<div class="hero today"><div class="wrap">
    <div class="week-strip">${dates.map(d => { const x = parseISO(d); return `<button data-d="${d}" class="${d === date ? 'on' : ''} ${d === now ? 'now' : ''}" aria-label="${x.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}"><span>${x.toLocaleDateString(undefined, { weekday: 'narrow' })}</span><b>${x.getDate()}</b></button>`; }).join('')}</div>
    <div class="today-head">${ring(done, steps.length)}<div><p class="eyebrow">${date === now ? 'Today' : parseISO(date).toLocaleDateString(undefined, { weekday: 'long' })} · ${esc(plan.day.theme)}</p>
    <h1>${plan.busy ? 'A light day' : plan.rest ? 'Rest day' : done === steps.length ? 'All done!' : `${steps.length - done} small step${steps.length - done > 1 ? 's' : ''} left`}</h1>
    <p class="sub">${plan.busy || plan.rest ? 'Just these simple things.' : `About ${plan.used} minutes${teen ? `. ${esc(c.name)} chooses` : ''}`}</p></div></div>
  </div></div>
  <div class="wrap steps">
    ${steps.map((s, n) => stepCard(s, n, s === current, isDone(s), skipped.has(s.key), sIdx >= 2)).join('')}
    ${done === steps.length && steps.length ? `<div class="celebrate">${ico('star', '#ffc94a', 56, 'pop')}<h2>Wonderful day!</h2><p>Now it's free play time.</p></div>` : ''}
    <a class="step plain" href="#food">${ico('food', COLOR.food, 40)}<div class="grow"><b>${meal ? esc(meal.meal.name) + ': ' + esc(meal.opt.name) : 'Eat well today'}</b><span class="meta">See the whole day's food</span></div><span class="chev">›</span></a>
    <div class="step plain">${ico('play', COLOR.play, 40)}<div class="grow"><b>${teen ? 'Free time, their way' : 'Free play'}</b><span class="meta">${teen ? 'Unplanned time matters' : 'They lead, you join if invited'}</span></div></div>
    <div class="row center">${plan.busy ? '<button class="link" id="unbusy">Back to the full plan</button>' : plan.rest ? '<button class="link" id="unrest">Plan a few activities anyway</button>' : '<button class="link" id="busy">Busy or hard day? Do just the basics</button>'}</div>
  </div>`;
  $$('[data-d]').forEach(b => b.onclick = () => { date = b.dataset.d; render(); });
  const flag = (k, v) => { S[k] ||= {}; if (v) S[k][plan.key] = true; else delete S[k][plan.key]; persist(); render(); };
  $('#busy') && ($('#busy').onclick = () => flag('busy', true));
  $('#unbusy') && ($('#unbusy').onclick = () => flag('busy', false));
  $('#unrest') && ($('#unrest').onclick = () => flag('unrest', true));
  $$('[data-open]').forEach(b => b.onclick = () => detail(b.dataset.open));
  $$('[data-done]').forEach(b => b.onclick = () => feedback(b.dataset.done));
  $$('[data-skip]').forEach(b => b.onclick = () => { S.skipped ||= {}; (S.skipped[plan.key] ||= []).push(b.dataset.skip); persist(); render(); });
  $$('[data-swap]').forEach(b => b.onclick = () => { swap(S, c, date, b.dataset.swap, b.dataset.act); persist(); render(); });
  $$('[data-choose]').forEach(b => b.onclick = () => choose(b.dataset.choose));
  $$('[data-mini]').forEach(b => b.onclick = () => { S.mini ||= {}; const l = S.mini[plan.key] ||= []; const i = l.indexOf(b.dataset.mini); i < 0 ? l.push(b.dataset.mini) : l.splice(i, 1); persist(); render(); });
  $$('[data-expand]').forEach(b => b.onclick = () => { S.skipped[plan.key] = S.skipped[plan.key].filter(x => x !== b.dataset.expand); persist(); render(); });
}
function stepCard(s, n, current, done, skipped, choose) {
  if (s.mini) return `<button class="step ${done ? 'done' : ''}" data-mini="${s.key}"><span class="num">${done ? ico('check', '#fff', 20) : n + 1}</span><div class="grow"><b>${esc(s.text)}</b></div></button>`;
  const a = s.a, slot = s.slot, col = COLOR[slot.id];
  const title = a ? a.name : s.focus;
  if (!current) return `<div class="step ${done ? 'done' : ''} ${skipped ? 'skipped' : ''}" style="--c:${col}"><span class="num">${done ? ico('check', '#fff', 20) : n + 1}</span>${ico(slot.id, col, 32)}<div class="grow"><b>${esc(title)}</b><span class="meta">${esc(slot.label)} · ${s.minutes || 5} min${skipped ? ' · skipped' : ''}</span></div>${skipped ? `<button class="link" data-expand="${esc(s.key)}">Do it</button>` : a ? `<button class="icon-btn" data-open="${esc(a.id)}" aria-label="Details">›</button>` : ''}</div>`;
  const how = a ? a.steps.slice(0, 3) : [];
  const vary = a && s.off > 0 && a.harder ? `<p class="hint">${ico('star', '#f2a93b', 18)} Ready for more: ${esc(short(a.harder, 110))}</p>` : a && s.off < 0 && a.easier ? `<p class="hint">${ico('star', '#f2a93b', 18)} Start gently: ${esc(short(a.easier, 110))}</p>` : '';
  return `<div class="step current" style="--c:${col}">
    <div class="pic" style="background:${col}">${ico(slot.id, '#fff', 64, 'bob')}<span class="mins">${s.minutes || 5} min</span></div>
    <div class="body"><p class="eyebrow" style="color:${col}">Step ${n + 1} · ${esc(slot.label)}</p><h2>${esc(title)}</h2>
    <p>${esc(short(a ? a.objective : s.objective, 120))}</p>
    ${how.length ? `<ol class="how">${how.map(t => `<li>${esc(short(t, 110))}</li>`).join('')}</ol>` : `<p class="meta">Five minutes of play or chat around this is plenty.</p>`}
    ${vary}
    ${a && (a.supRank >= 4 || a.professional) ? `<p class="safe">${ico('shield', 'var(--coral)', 18)} ${esc(a.supRank >= 4 ? 'Stay within arm’s reach' : 'Needs a trained adult')}</p>` : a && a.safety ? `<p class="safe soft">${ico('shield', '#f2a93b', 18)} ${esc(short(a.safety, 100))}</p>` : ''}
    <div class="acts"><button class="primary big" data-done="${esc(s.key)}">${ico('check', '#fff', 22)} Done</button>${a ? `<button data-open="${esc(a.id)}">How to</button>` : ''}
    <button class="ghost" data-skip="${esc(s.key)}">Skip</button>${a ? `${choose ? `<button class="ghost" data-choose="${slot.id}">Let them pick</button>` : `<button class="ghost" data-swap="${slot.id}" data-act="${esc(a.id)}">Swap</button>`}` : ''}</div></div></div>`;
}
function choose(slotId) {
  const c = child(), opts = choicesFor(D, S, c, date, slotId);
  sheet(`<h2>${esc(c.name)} picks one</h2><div class="list">${opts.map(r => `<button class="row-btn" data-pick="${esc(r.a.id)}">${ico(slotOf(r.a.cat).id, COLOR[slotOf(r.a.cat).id], 36)}<span><b>${esc(r.a.name)}</b><br><span class="meta">${r.a.dMin} min · ${esc(short(r.a.objective, 60))}</span></span></button>`).join('')}</div>`,
    (s, close) => s.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { setPick(S, c, date, slotId, b.dataset.pick); persist(); close(); render(); }));
}

// One-tap feedback: tap a face. Challenge and notes are optional.
function feedback(key) {
  const c = child(), a = D.act[key], cat = a ? a.cat : key.replace('cat:', '');
  let fit = 'right';
  sheet(`<h2>How was it?</h2><p class="meta">${esc(a ? a.name : catName(cat))}</p>
  <div class="seg" id="fit">${[['easy', 'Too easy'], ['right', 'Just right'], ['hard', 'Too hard']].map(([k, t]) => `<button data-v="${k}" aria-pressed="${k === fit}">${t}</button>`).join('')}</div>
  <div class="faces">${FACES.map(([v, t, svg]) => `<button data-e="${v}"><svg viewBox="0 0 48 48" width="64" height="64" aria-hidden="true">${svg}</svg><span>${t}</span></button>`).join('')}</div>
  <p class="meta center">Tap a face to save</p>
  <details><summary>Add a note or what you noticed</summary><textarea id="fn" placeholder="Optional"></textarea>
  <div class="chips">${(D.talent?.signals || []).filter(x => x.id !== 'enjoy').map(x => `<button class="chip" data-sig="${x.id}" aria-pressed="false">${esc(x.name)}</button>`).join('')}</div></details>`, (s, close) => {
    s.querySelectorAll('#fit button').forEach(b => b.onclick = () => { s.querySelectorAll('#fit button').forEach(x => x.setAttribute('aria-pressed', x === b)); fit = b.dataset.v; });
    s.querySelectorAll('[data-sig]').forEach(b => b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'));
    s.querySelectorAll('[data-e]').forEach(b => b.onclick = () => {
      const enjoy = +b.dataset.e, sig = { choose: 0, enjoy: enjoy === 3 ? 3 : enjoy - 1, persist: 0, improve: 0, create: 0 };
      s.querySelectorAll('[data-sig][aria-pressed=true]').forEach(x => sig[x.dataset.sig] = 2);
      S.logs.push({ id: store.uid(), child: c.id, act: a ? a.id : null, cat, date, enjoy, fit, done: 'yes', sig, note: s.querySelector('#fn').value.trim(), at: new Date().toISOString() });
      persist(); close(); render();
      const off = levelOffset(S, c, cat, D);
      toast(off > 0 ? 'Saved. Next time it gets a bit harder.' : off < 0 ? 'Saved. Next time it starts gentler.' : enjoy === 3 ? 'Saved. Lovely!' : 'Saved');
    });
  });
}

// ---------- Food: the whole day at a glance ----------
const foodPlan = st => D.food?.plans?.find(p => p.stages.includes(st.id));
const dietOk = (c, o) => (c.diet || 'e') === 'n' || o.diet === 'v' || (c.diet === 'e' && o.diet === 'e');
function mealPick(c, m, d) {
  const opts = m.options.filter(o => dietOk(c, o));
  const shift = S.food?.[`${c.id}|${d}`]?.[m.id]?.shift || 0;
  const n = Math.floor(parseISO(d) / 864e5) + m.id.length + shift;
  return { opts, opt: opts[((n % opts.length) + opts.length) % opts.length] };
}
function nextMeal(c, st) {
  const fp = foodPlan(st); if (!fp) return null;
  const eaten = S.food?.[`${c.id}|${date}`] || {};
  const m = fp.meals.find(m => !eaten[m.id]?.eaten) || fp.meals[0];
  return { meal: m, opt: mealPick(c, m, date).opt };
}
function food() {
  const c = child(), st = stageFor(D, devMonths(c, date)), fp = st && foodPlan(st);
  if (!fp) { $('#main').innerHTML = `<div class="wrap pad"><h1>Food</h1><p>Food plans begin at age one. Follow your doctor's feeding advice until then.</p></div>`; return; }
  const key = `${c.id}|${date}`, rec = (S.food ||= {})[key] ||= {};
  const eaten = fp.meals.filter(m => rec[m.id]?.eaten).length;
  const F = D.food;
  const srcs = [...new Set(F.sources.map(r => D.ref[r]).filter(Boolean).map(r => r.publisher.replace(/\s*\(.*\)/, '')))];
  $('#main').innerHTML = `<div class="hero food"><div class="wrap"><div class="today-head">${ring(eaten, fp.meals.length)}<div><p class="eyebrow">${esc(c.name)} · ${esc(fp.title)}</p><h1>Today's food</h1><p class="sub">${esc(fp.texture)}</p></div></div>
  <div class="seg light" id="diet">${[['v', 'Veg'], ['e', 'Veg + egg'], ['n', 'All']].map(([v, t]) => `<button data-v="${v}" aria-pressed="${(c.diet || 'e') === v}">${t}</button>`).join('')}</div></div></div>
  <div class="wrap">
    <div class="timeline">${fp.meals.map(m => { const { opt, opts } = mealPick(c, m, date); const done = rec[m.id]?.eaten; return `<div class="meal ${done ? 'done' : ''}">
      <span class="time">${esc(m.time)}</span><span class="dot"></span>
      <div class="mcard">${ico(foodIcon(opt.name), FOODCOL[foodIcon(opt.name)], 44)}<div class="grow"><p class="eyebrow">${esc(m.name)}</p><b>${esc(opt.name)}</b>${opt.diet !== 'v' ? ` <span class="tag ${opt.diet}">${opt.diet === 'e' ? 'Egg' : 'Non-veg'}</span>` : ''}</div>
      <div class="mbtns"><button class="icon-btn ${done ? 'on' : ''}" data-eat="${m.id}" aria-label="${done ? 'Eaten' : 'Mark as eaten'}">${ico('check', done ? '#fff' : 'var(--muted)', 20)}</button>${opts.length > 1 ? `<button class="icon-btn" data-next="${m.id}" aria-label="Show another idea">↻</button>` : ''}</div></div></div>`; }).join('')}</div>
    <p class="meta center">Tap ↻ for another idea, ✓ when eaten.</p>
    <section><h2>A balanced plate</h2><div class="plate-wrap">${plateSVG(F.plate)}<ul class="legend">${F.plate.map((p, i) => `<li><i style="background:${['#3aa877', '#f2a93b', '#ff7a66'][i]}"></i>${esc(p.part)}</li>`).join('')}<li><i style="background:#9ec9ff"></i>${esc(F.plate_note)}</li></ul></div></section>
    <section><h2>Good to know</h2><div class="tips">${fp.tips.map((t, i) => `<div class="tipc">${ico(['cup', 'fruit', 'shield', 'star', 'me'][i % 5], ['#4f7df5', '#3aa877', '#ff7a66', '#f2a93b', '#b46be0'][i % 5], 30)}<span>${esc(t)}</span></div>`).join('')}</div>
    <p class="meta">${esc(F.care_note)} Based on guidance from ${srcs.map(esc).join(', ')}.</p></section>
    ${nutritionActs(st)}
  </div>`;
  $$('#diet button').forEach(b => b.onclick = () => { c.diet = b.dataset.v; persist(); render(); });
  $$('[data-eat]').forEach(b => b.onclick = () => { const r = rec[b.dataset.eat] ||= {}; r.eaten = !r.eaten; persist(); render(); });
  $$('[data-next]').forEach(b => b.onclick = () => { const r = rec[b.dataset.next] ||= {}; r.shift = (r.shift || 0) + 1; persist(); render(); });
  $$('[data-open]').forEach(b => b.onclick = () => detail(b.dataset.open));
}
function plateSVG(parts) {
  let a0 = -90; const col = ['#3aa877', '#f2a93b', '#ff7a66'];
  const seg = parts.map((p, i) => { const a1 = a0 + p.share * 3.6, r = 58, x0 = 70 + r * Math.cos(a0 * Math.PI / 180), y0 = 70 + r * Math.sin(a0 * Math.PI / 180), x1 = 70 + r * Math.cos(a1 * Math.PI / 180), y1 = 70 + r * Math.sin(a1 * Math.PI / 180); const d = `M70 70L${x0.toFixed(1)} ${y0.toFixed(1)}A${r} ${r} 0 ${p.share > 50 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}z`; a0 = a1; return `<path d="${d}" fill="${col[i]}"/>`; }).join('');
  return `<svg class="plate" viewBox="0 0 180 140" width="220" role="img" aria-label="Half the plate vegetables and fruit, a quarter grains, a quarter protein"><circle cx="70" cy="70" r="66" fill="#fff" stroke="var(--line)" stroke-width="3"/>${seg}<circle cx="70" cy="70" r="58" fill="none" stroke="#fff" stroke-width="2"/><rect x="146" y="58" width="22" height="40" rx="5" fill="#9ec9ff"/><rect x="146" y="58" width="22" height="10" rx="5" fill="#fff" opacity=".6"/></svg>`;
}
function nutritionActs(st) {
  const acts = D.activities.filter(a => a.cat === 'nutrition' && a.stageIds.includes(st.id));
  return acts.length ? `<section><h2>Cook and explore together</h2><div class="list">${acts.map(a => `<button class="row-btn" data-open="${esc(a.id)}">${ico('food', COLOR.food, 36)}<span><b>${esc(a.name)}</b><br><span class="meta">${esc(a.durText)}</span></span></button>`).join('')}</div></section>` : '';
}

// ---------- Explore: activities, books, questions ----------
function exploreView() {
  const c = child(), m = devMonths(c, iso(new Date())), st = stageFor(D, m);
  const tabs = [['acts', 'Activities', 'today'], ['books', 'Books', 'book'], ['ask', 'Questions', 'question']];
  let body = '', qs = [];
  if (explore.tab === 'acts') {
    const q = explore.q.toLowerCase();
    const list = D.activities.filter(a => (explore.all || (m >= a.minM - 6 && m <= a.maxM + 12)) && (!explore.group || slotOf(a.cat).id === explore.group)
      && (!q || [a.name, a.objective, catName(a.cat), ...a.materials].join(' ').toLowerCase().includes(q)));
    body = `<input type="search" id="eq" placeholder="Search activities" value="${esc(explore.q)}">
    <div class="groups">${[['', 'All', 'star'], ...SLOTS.map(s => [s.id, s.label, s.id])].map(([id, t, i]) => `<button class="g ${explore.group === id ? 'on' : ''}" data-g="${id}">${ico(i, id ? COLOR[id] : '#f2a93b', 30)}<span>${t}</span></button>`).join('')}</div>
    <p class="meta">${list.length} activities${explore.all ? '' : ` for ${esc(c.name)}'s age`} · <button class="link" id="eall">${explore.all ? 'Show for this age' : 'Show all ages'}</button></p>
    <div class="list">${list.slice(0, 80).map(a => { const sl = slotOf(a.cat); return `<button class="row-btn" data-open="${esc(a.id)}">${ico(sl.id, COLOR[sl.id], 36)}<span><b>${esc(a.name)}</b><br><span class="meta">${esc(a.durText)} · ${esc(a.diffLabel)}${a.supRank >= 4 ? ' · stay close' : ''}</span></span></button>`; }).join('')}</div>
    ${list.length > 80 ? '<p class="meta">Search to see more.</p>' : ''}`;
  } else if (explore.tab === 'books') body = booksBody(c, st);
  else {
    qs = D.curiosity.map(p => ({ p, s: p.steps.find(x => x.stage_id === st?.id) })).filter(x => x.s);
    const cols = Object.values(COLOR);
    body = `<p class="meta">Wonder together. Nobody needs to know the answer.</p><div class="qgrid">${qs.map(({ p, s }, i) => `<button class="qcard" data-q="${i}">${ico('question', cols[i % 7], 34)}<b>${esc(s.questions?.[0] || p.topic)}</b><span class="meta">${esc(p.topic)}</span></button>`).join('')}</div>`;
  }
  $('#main').innerHTML = `<div class="wrap pad"><div class="seg big" id="et">${tabs.map(([id, t, i]) => `<button data-t="${id}" aria-pressed="${explore.tab === id}">${ico(i, 'currentColor', 20)} ${t}</button>`).join('')}</div>${body}</div>`;
  $$('#et button').forEach(b => b.onclick = () => { explore.tab = b.dataset.t; render(); });
  $('#eq') && ($('#eq').oninput = e => { explore.q = e.target.value; const pos = e.target.selectionStart; render(); const n = $('#eq'); n.focus(); n.setSelectionRange(pos, pos); });
  $$('[data-g]').forEach(b => b.onclick = () => { explore.group = b.dataset.g; render(); });
  $('#eall') && ($('#eall').onclick = () => { explore.all = !explore.all; render(); });
  $$('[data-open]').forEach(b => b.onclick = () => detail(b.dataset.open));
  $$('[data-q]').forEach(b => b.onclick = () => { const { p, s } = qs[+b.dataset.q]; sheet(`<p class="eyebrow">${esc(p.topic)}</p>${(s.questions || []).map(q => `<h2>${esc(q)}</h2>`).join('')}<div class="tipc">${ico('create', COLOR.create, 30)}<span><b>Try:</b> ${esc(s.activity)}</span></div>${s.discussion ? `<div class="tipc">${ico('connect', COLOR.connect, 30)}<span><b>Talk:</b> ${esc(s.discussion)}</span></div>` : ''}`); });
  bindBooks(c);
}
function bookCover(b, size = 'm') {
  const h = [...b.title].reduce((x, ch) => x + ch.charCodeAt(0), 0) % 360;
  return `<span class="cover ${size}" style="background:hsl(${h} 50% 40%)"><span>${esc(b.title.split(/[,:(]/)[0])}</span></span>`;
}
function booksBody(c, st) {
  if (!st) return '';
  const recs = D.books.filter(b => b.stage_id === st.id), mine = S.books.filter(b => b.child === c.id);
  const readSet = new Set(mine.map(b => b.title.toLowerCase()));
  const guide = b => D.bookGuide[b.id] || { good: b.why, tip: '', themes: [] };
  const likes = new Set([...(c.interests || []), ...interestTrends(D, S, c).filter(t => t.trend === 'growing').flatMap(t => t.categories)]);
  const score = b => guide(b).themes.filter(t => likes.has(t) && t !== 'reading_literature').length * 2 + (((parseInt(b.id.replace(/\D/g, ''), 10) || 0) * 7) % 5) / 5;
  const sorted = recs.filter(b => !readSet.has(b.title.toLowerCase())).sort((a, b) => score(b) - score(a));
  const off = sorted.length ? (bookSkip * 3) % sorted.length : 0;
  const picks = sorted.slice(off).concat(sorted.slice(0, off)).slice(0, 3);
  return `<h2>Read next</h2>${picks.length ? `<div class="picks">${picks.map(b => `<button class="pick-book" data-book="${esc(b.id)}">${bookCover(b, 'l')}<span><b>${esc(b.title)}</b><span class="meta">${esc(short(guide(b).good, 80))}</span><span class="why">Why it's good ›</span></span></button>`).join('')}</div>
    ${sorted.length > 3 ? '<button class="link" id="bmore">Show other picks</button>' : ''}` : `<p>You've read every book on this list. Wonderful!</p>`}
  <h2>All for ages ${esc(st.ages)}</h2><div class="shelf">${recs.map(b => `<button class="shelf-book ${readSet.has(b.title.toLowerCase()) ? 'read' : ''}" data-book="${esc(b.id)}">${bookCover(b)}${readSet.has(b.title.toLowerCase()) ? `<span class="badge">${ico('check', '#fff', 14)}</span>` : ''}<span class="t">${esc(b.title)}</span></button>`).join('')}</div>
  <p class="meta">${mine.length} book${mine.length === 1 ? '' : 's'} read · <button class="link" id="blog">Reading log</button></p>`;
}
function bindBooks(c) {
  $$('[data-book]').forEach(b => b.onclick = () => bookSheet(c, D.books.find(x => x.id === b.dataset.book)));
  $('#bmore') && ($('#bmore').onclick = () => { bookSkip++; refresh(); });
  $('#blog') && ($('#blog').onclick = () => readingLog(c));
}
function bookSheet(c, b) {
  const g = D.bookGuide[b.id] || { good: b.why, tip: '', themes: [] };
  const hit = g.themes.filter(t => (c.interests || []).includes(t) && t !== 'reading_literature');
  sheet(`<div class="book-head">${bookCover(b, 'l')}<div><h2>${esc(b.title)}</h2><p class="meta">${esc(b.author || '')}</p><span class="chip">${esc(b.type || '')}</span></div></div>
  <div class="tipc">${ico('star', '#f2a93b', 30)}<span><b>Why it's good:</b> ${esc(g.good)}</span></div>
  ${hit.length ? `<div class="tipc">${ico('connect', COLOR.connect, 30)}<span><b>Good for ${esc(c.name)}:</b> it connects to ${hit.map(catName).map(x => x.toLowerCase()).slice(0, 2).join(' and ')}.</span></div>` : ''}
  ${g.tip ? `<div class="tipc">${ico('words', COLOR.words, 30)}<span><b>Reading tip:</b> ${esc(g.tip)}</span></div>` : ''}
  ${b.note ? `<p class="meta">${esc(b.note)}</p>` : ''}
  <div class="row end"><button class="primary big" id="read">${ico('check', '#fff', 20)} We read this</button></div>`, (s, close) => {
    s.querySelector('#read').onclick = () => { S.books.push({ id: store.uid(), child: c.id, title: b.title, how: 'Read together', date: iso(new Date()) }); persist(); close(); refresh(); toast('Added to the reading log'); };
  });
}
function readingLog(c) {
  openPage('Reading log', () => { const mine = S.books.filter(b => b.child === c.id).slice().reverse(); return `<div class="row"><input id="bt" placeholder="Add a book title"><button class="primary" id="ba">Add</button></div>
    <div class="list">${mine.map(b => `<div class="row-btn">${ico('book', COLOR.words, 30)}<span><b>${esc(b.title)}</b><br><span class="meta">${esc(parseISO(b.date).toLocaleDateString())}</span></span><button class="link" data-bd="${esc(b.id)}">Remove</button></div>`).join('') || '<p class="meta">Books you read together appear here.</p>'}</div>`; },
  () => { $('#ba').onclick = () => { const t = $('#bt').value.trim(); if (t) { S.books.push({ id: store.uid(), child: c.id, title: t, how: 'Read together', date: iso(new Date()) }); persist(); refresh(); } };
    $$('[data-bd]').forEach(b => b.onclick = () => { S.books = S.books.filter(x => x.id !== b.dataset.bd); persist(); refresh(); }); });
}

// ---------- Activity detail ----------
function detail(id) {
  const a = D.act[id]; if (!a) return;
  const sl = slotOf(a.cat), col = COLOR[sl.id];
  sheet(`<div class="pic wide" style="background:${col}">${ico(sl.id, '#fff', 72, 'bob')}</div>
  <p class="eyebrow" style="color:${col}">${esc(catName(a.cat))}</p><h2>${esc(a.name)}</h2>
  <div class="facts"><span>${ico('clock', 'var(--muted)', 18)} ${esc(a.durText)}</span><span>${ico('chart', 'var(--muted)', 18)} ${esc(a.diffLabel)}</span><span>${ico('me', 'var(--muted)', 18)} ${a.ageLabel ? esc(a.ageLabel) : Math.floor(a.minM / 12) + '–' + Math.floor(a.maxM / 12) + ' yrs'}</span></div>
  <p class="safe ${a.supRank >= 4 || a.professional ? '' : 'soft'}">${ico('shield', a.supRank >= 4 ? 'var(--coral)' : '#f2a93b', 18)} ${esc(a.supLabel)}</p>
  <p>${esc(a.objective)}</p>
  <h3>How to do it</h3><ol class="how big">${a.steps.map(t => `<li>${esc(t)}</li>`).join('')}</ol>
  ${a.materials.length ? `<h3>You need</h3><div class="chips">${a.materials.map(m => `<span class="chip">${esc(m)}</span>`).join('')}</div>` : ''}
  ${a.safety ? `<div class="tipc">${ico('shield', 'var(--coral)', 28)}<span><b>Safety:</b> ${esc(a.safety)}</span></div>` : ''}
  ${a.easier ? `<div class="tipc">${ico('chart', COLOR.words, 26)}<span><b>Easier:</b> ${esc(a.easier)}</span></div>` : ''}${a.harder ? `<div class="tipc">${ico('star', '#f2a93b', 26)}<span><b>Harder:</b> ${esc(a.harder)}</span></div>` : ''}
  <details><summary>Why it matters</summary><p>${esc(a.why)}</p>${a.progression ? `<p><b>Next:</b> ${esc(a.progression)}</p>` : ''}<p class="meta">${esc(EVIDENCE[a.evidence] || '')}</p></details>`);
}

// ---------- Child: growth and everything else, one tap away ----------
function me() {
  const c = child(), st = stageFor(D, devMonths(c, iso(new Date())));
  const tiles = [['age', 'This age', 'me'], ['paths', 'Progress', 'chart'], ['interests', 'Interests', 'star'], ['moments', 'Feelings and values', 'connect'], ['history', 'History', 'clock'], ['reading', 'Reading log', 'book'], ['safety', 'Safety', 'shield'], ['edit', 'Edit child', 'gear'], ['data', 'Backup and sources', 'explore']];
  const logs = S.logs.filter(l => l.child === c.id), cols = Object.values(COLOR);
  $('#main').innerHTML = `<div class="hero me"><div class="wrap"><div class="today-head">${avatar(c, 72)}<div><h1>${esc(c.name)}</h1><p class="sub">${esc(ageText(Math.max(0, ageMonths(c, iso(new Date())))))}${st ? ' · ' + esc(st.name) : ''}</p></div></div>
  <div class="stats"><div><b>${logs.length}</b><span>activities</span></div><div><b>${new Set(logs.map(l => D.act[l.act]?.cat || l.cat)).size}</b><span>areas tried</span></div><div><b>${S.books.filter(b => b.child === c.id).length}</b><span>books</span></div></div></div></div>
  <div class="wrap"><div class="tiles">${tiles.map(([id, t, i], n) => `<button class="tile" data-tile="${id}">${ico(i, cols[n % 7], 36)}<span>${t}</span></button>`).join('')}</div></div>`;
  $$('[data-tile]').forEach(b => b.onclick = () => { if (!st && !['edit', 'data', 'reading', 'history'].includes(b.dataset.tile)) return toast('This starts at age one'); ({ age: ageInfo, paths, interests, moments, history, reading: () => readingLog(c), safety, edit: () => onboard(c), data: dataPage }[b.dataset.tile])(); });
}
function openPage(title, html, bind) {
  $('#page')?.remove();
  const draw = () => { const s = $('#page'); if (!s) return; s.querySelector('.pbody').innerHTML = html(); bind?.(); };
  const s = document.createElement('div'); s.className = 'sheet full'; s.id = 'page';
  s.innerHTML = `<div role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="phead"><button class="icon-btn" id="pback" aria-label="Back">‹</button><h2>${esc(title)}</h2></div><div class="pbody"></div></div>`;
  document.body.append(s); page = { draw };
  s.querySelector('#pback').onclick = () => { s.remove(); page = null; render(); };
  draw();
}
const ul = xs => `<ul class="clean">${(xs || []).map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const fold = (t, inner, open) => `<details class="fold" ${open ? 'open' : ''}><summary>${t}</summary>${inner}</details>`;
function ageInfo() {
  const c = child(), st = stageFor(D, devMonths(c, iso(new Date())));
  const dk = Object.keys(st.domains || {}), cols = Object.values(COLOR);
  openPage(`Ages ${st.ages}`, () => `<p>${esc(short(st.overview, 260))}</p>
    ${fold('What helps most now', ul(st.parents_encourage), true)}
    ${fold('What grows at this age', `<div class="list">${dk.map((k, i) => `<div class="tipc">${ico(['move', 'think', 'words', 'connect', 'create', 'life'][i % 6], cols[i % 7], 28)}<span><b>${esc(k.replace(/_/g, ' ').replace(/^./, x => x.toUpperCase()))}:</b> ${esc(st.domains[k])}</span></div>`).join('')}</div>`)}
    ${c.hideMilestones ? '' : fold('Things many children do around this age', `<p class="note">Common markers, not deadlines. Children vary a lot. If something worries you, talk to your doctor or teacher.</p>${(st.milestones || []).map(g => `<h3>Around ${esc(g.age)}</h3>${ul(g.items)}`).join('')}`)}
    ${fold('Not fair to expect yet', ul(st.inappropriate_expectations))}
    ${fold('Sleep, movement and screens', `<div class="list">${Object.entries(st.guidelines || {}).map(([k, v]) => `<div class="tipc">${ico({ physical_activity: 'move', sleep: 'clock', screens: 'explore' }[k] || 'star', COLOR.think, 28)}<span><b>${esc(k.replace(/_/g, ' ').replace(/^./, x => x.toUpperCase()))}:</b> ${esc(v)}</span></div>`).join('')}</div>`)}
    ${fold('When to talk to a doctor', `<p>Raising a worry early is never an overreaction.</p>${ul(st.talk_to_professional)}`)}`);
}
function paths() {
  const c = child(), st = stageFor(D, devMonths(c, iso(new Date())));
  pathCat ||= c.interests?.[0] || D.paths[0]?.category_id;
  openPage('Progress', () => {
    const lp = D.path[pathCat], pr = progression(D, S, c, pathCat, st), step = lp?.steps[pr.L], marks = S.marks[c.id] ||= {};
    const sl = slotOf(pathCat);
    return `<select id="pc" aria-label="Area">${D.paths.map(p => `<option value="${esc(p.category_id)}" ${p.category_id === pathCat ? 'selected' : ''}>${esc(catName(p.category_id))}</option>`).join('')}</select>
    <div class="ladder">${lp.steps.map((s, i) => `<span class="${i === pr.L ? 'on' : i < pr.L ? 'past' : ''}" style="--c:${COLOR[sl.id]}">${s.level}</span>`).join('')}</div>
    <h2>${esc(step.focus)}</h2>
    ${pr.rule === 'up' ? `<div class="tipc">${ico('star', '#f2a93b', 30)}<span><b>Ready for the next level?</b><br><button class="primary" data-lv="1">Move up</button> <button class="ghost" data-lv="0">Not yet</button></span></div>` : pr.rule === 'back' ? `<div class="tipc">${ico('chart', COLOR.words, 30)}<span><b>Build foundations for a while?</b><br><button class="primary" data-lv="-1">Use earlier activities</button> <button class="ghost" data-lv="0">Keep as is</button></span></div>` : ''}
    <p class="meta">Tap what you notice. No scores.</p>
    ${step.objective_ids.map(id => D.obj[id]).filter(Boolean).map(o => `<div class="obj"><span>${esc(o.text)}</span><div class="seg small">${[['no', 'Not yet'], ['some', 'Sometimes'], ['often', 'Usually']].map(([k, t]) => `<button data-o="${esc(o.id)}" data-v="${k}" aria-pressed="${marks[o.id] === k}">${t}</button>`).join('')}</div></div>`).join('')}
    ${fold('Signs of progress', ul(step.progress_indicators))}`;
  }, () => {
    $('#pc').onchange = e => { pathCat = e.target.value; refresh(); };
    $$('[data-o]').forEach(b => b.onclick = () => { const mk = S.marks[child().id]; mk[b.dataset.o] = mk[b.dataset.o] === b.dataset.v ? undefined : b.dataset.v; persist(); refresh(); });
    $$('[data-lv]').forEach(b => b.onclick = () => { const lv = (S.levels ||= {})[child().id] ||= {}; if (b.dataset.lv !== '0') { lv[pathCat] = (lv[pathCat] || 0) + +b.dataset.lv; persist(); refresh(); } else b.closest('.tipc').remove(); });
  });
}
function interests() {
  const c = child(), T = D.talent || {};
  const TW = { growing: ['Growing', '#3aa877'], steady: ['Steady', '#4f7df5'], fading: ['Quieter lately', '#aab1d8'] };
  openPage('Interests', () => { const tr = interestTrends(D, S, c); return `<p class="note">Interests show up slowly, over months. These are gentle trends, never labels.</p>
    <div class="list">${tr.map(t => `<div class="row-btn">${ico('star', t.trend ? TW[t.trend][1] : 'var(--line)', 30)}<span><b>${esc(t.name)}</b><br><span class="meta">${t.trend ? TW[t.trend][0] : t.n ? 'Too early to tell' : 'Not tried yet'}</span></span></div>`).join('')}</div>
    ${fold('Five things to watch', `<div class="list">${(T.signals || []).map(s => `<div class="tipc">${ico('star', '#f2a93b', 26)}<span><b>${esc(s.name)}:</b> ${esc(s.description)}</span></div>`).join('')}</div>`)}
    ${fold('Do and avoid', `<h3>Do</h3>${ul(T.parent_dos)}<h3>Avoid</h3>${ul(T.parent_donts)}`)}`; });
}
function moments() {
  const c = child(), st = stageFor(D, devMonths(c, iso(new Date())));
  openPage('Feelings and values', () => `<p class="meta">When one of these moments happens, try this.</p>
    <div class="list">${(D.sel?.modules || []).filter(x => x.stage_id === st.id).map(x => `<details class="fold"><summary>${ico('connect', COLOR.connect, 22)} ${esc(x.situation)}</summary><p>${esc(x.exercise)}</p><p class="meta">${esc(x.theme)}</p></details>`).join('')}</div>`);
}
function history() {
  const c = child(), F = { 1: 'Not keen', 2: 'Okay', 3: 'Loved it' };
  openPage('History', () => { const logs = S.logs.filter(l => l.child === c.id).slice().reverse(); return logs.length ? `<div class="list">${logs.map(l => { const sl = slotOf(D.act[l.act]?.cat || l.cat); return `<div class="row-btn">${ico(sl.id, COLOR[sl.id], 30)}<span><b>${esc(D.act[l.act]?.name || catName(l.cat))}</b><br><span class="meta">${esc(parseISO(l.date).toLocaleDateString())} · ${F[l.enjoy]}${l.note ? ' · ' + esc(l.note) : ''}</span></span><button class="link" data-del="${esc(l.id)}">Remove</button></div>`; }).join('')}</div>` : '<p class="meta">Activities you finish appear here.</p>'; },
  () => $$('[data-del]').forEach(b => b.onclick = () => { S.logs = S.logs.filter(l => l.id !== b.dataset.del); persist(); refresh(); }));
}
function safety() {
  const c = child(), m = ageMonths(c, iso(new Date())), SS = D.standards || {};
  const fits = s => { if (/all/i.test(s)) return true; const r = String(s).match(/(\d+)\s*-\s*(\d+)/); return !r || (m >= +r[1] * 12 && m <= +r[2] * 12 + 11); };
  openPage('Safety', () => `<div class="list">${D.safety.filter(g => fits(g.ages)).map(g => fold(`${ico('shield', 'var(--coral)', 22)} ${esc(g.area)}`, `<p>${esc(g.text)}</p>`)).join('')}</div>
    ${fold('Who to talk to', ul(SS.professional_guidance))}${fold('What LittleVerse never does', ul(SS.never))}`);
}
function dataPage() {
  openPage('Backup and sources', () => `<p>Everything stays on this device${store.isPersistent() ? '' : '. This browser is not saving right now'}.</p>
    <div class="row"><button id="bk">Copy backup</button></div><textarea id="rs" placeholder="Paste a backup here to restore"></textarea><div class="row"><button id="rb">Restore</button></div><p id="rmsg" class="meta"></p>
    ${fold('Sources', `<div class="list">${D.references.map(r => `<p>${esc(r.publisher)}: ${esc(r.title)} (${esc(r.date)}) ${/^https:\/\//.test(r.url || '') ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">Open</a>` : ''}</p>`).join('')}</div>`)}`,
  () => { $('#bk').onclick = () => navigator.clipboard?.writeText(JSON.stringify(S)).then(() => toast('Backup copied'), () => toast("Copying isn't allowed here"));
    $('#rb').onclick = () => { try { const o = JSON.parse($('#rs').value); if (!Array.isArray(o.children)) throw 0; store.replaceAll(o); S = store.load(); toast('Restored'); refresh(); } catch { $('#rmsg').textContent = "That doesn't look like a LittleVerse backup."; } }; });
}

// ---------- Sheet ----------
function sheet(html, after) {
  const s = document.createElement('div'); s.className = 'sheet'; s.innerHTML = `<div role="dialog" aria-modal="true"><button class="x icon-btn" data-close aria-label="Close">✕</button>${html}</div>`;
  const close = () => { s.remove(); document.removeEventListener('keydown', k); };
  const k = e => e.key === 'Escape' && close();
  s.addEventListener('click', e => { if (e.target === s || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', k); document.body.append(s);
  after?.(s, close); return close;
}

function go(v) { if (location.hash !== '#' + v) location.hash = v; else { view = v; render(); } }
function route() { const h = location.hash.slice(1); view = TABS.some(([id]) => id === h) ? h : 'today'; $('#page')?.remove(); page = null; render(); window.scrollTo?.({ top: 0 }); }

async function start() {
  $('#main').innerHTML = `<div class="wrap empty">${PLANET}<p>Loading…</p></div>`;
  D = await loadData(); S = store.load();
  for (const c of S.children) c.diet ||= 'e';
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ view, date }));
  const boot = d => { if (d?.date) date = d.date; route(); };
  addEventListener('hashchange', route);
  hot?.ready ? hot.ready(boot) : boot(hot?.data);
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !location.hostname.endsWith('claude.ai')) navigator.serviceWorker.register('sw.js').catch(() => {});
}
start();
}
