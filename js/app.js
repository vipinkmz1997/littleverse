import { loadData, EVIDENCE } from './data.js';
import * as store from './store.js';
import { PLAY, TEEN, iso, parseISO, ageMonths, devMonths, ageText, stageFor, buildDay, freeze, swap, setPick, choicesFor, weekDates, coverageDays, levelOffset, progression, interestTrends } from './engine.js';

{
const $ = s => document.querySelector(s);
const tidy = v => String(v ?? '').replace(/\s*\((?:REF-[A-Z0-9-]+(?:,\s*)?)+\)/g, m => { const ids = m.match(/REF-[A-Z0-9-]+/g) || []; const pubs = [...new Set(ids.map(i => (D?.ref?.[i]?.publisher || '').replace(/\s*\(.*\)/, '')).filter(Boolean))]; return pubs.length ? ` (${pubs.join(', ')})` : ''; }).replace(/\s*\((LV-[A-Z0-9-]+)\)/g, (m, id) => D?.act?.[id] ? ` (see “${D.act[id].name}”)` : '');
const esc = v => tidy(v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const VIEWS = [['today', 'Today'], ['week', 'Week'], ['library', 'Activities'], ['growth', 'Growth'], ['interests', 'Interests'], ['books', 'Books'], ['more', 'More']];
let bookSkip = 0, D, S, view = 'today', date = iso(new Date()), lib = { q: '', fits: true, cat: '', setting: '', grouping: '', dur: '', diff: '', sup: '' }, growTab = 'age', pathCat = null;

const child = () => S.children.find(c => c.id === S.active) || S.children[0];
const catName = id => D.cat[id]?.name || id;
const SETTING = { indoor: 'Indoors', outdoor: 'Outdoors', either: 'Indoors or out' };
const GROUP = { individual: 'One child', group: 'Group', either: 'Alone or with others' };
const ENJOY = { 1: 'Not keen', 2: 'It was fine', 3: 'Loved it' };
const FIT = { easy: 'Too easy', right: 'Just right', hard: 'Too hard' };
const MARK = { no: 'Not yet', some: 'Sometimes', often: 'Usually' };
const persist = () => store.save();
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.append(d); setTimeout(() => d.remove(), 2600); }

const PLANET = `<svg viewBox="0 0 320 220" role="img" aria-label="A small planet with a tree, a kite and a moon">
<g fill="#fff">${[[20,30,2],[70,14,1.5],[300,40,2],[270,190,1.5],[40,180,1.5],[150,12,1.2],[250,90,1.2],[12,110,1]].map(([x,y,r])=>`<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
<circle cx="268" cy="44" r="18" fill="#ffc94a"/><circle cx="276" cy="38" r="16" fill="var(--sky)"/>
<ellipse cx="160" cy="132" rx="128" ry="26" fill="none" stroke="#ff7a66" stroke-width="7" opacity=".9"/>
<circle cx="160" cy="120" r="72" fill="#ffc94a"/>
<path d="M98 150a72 72 0 0 0 124 0c-30 12-94 12-124 0z" fill="#f2a93b"/>
<path d="M32 132a128 26 0 0 0 256 0" fill="none" stroke="#ff7a66" stroke-width="7"/>
<rect x="128" y="70" width="6" height="26" rx="2" fill="#7a4a2a"/><circle cx="131" cy="62" r="18" fill="#3aa877"/><circle cx="120" cy="70" r="11" fill="#2f9165"/>
<rect x="164" y="80" width="30" height="22" rx="3" fill="#fff"/><path d="M160 82l19-16 19 16z" fill="#ff7a66"/><rect x="175" y="90" width="8" height="12" fill="#24307a"/>
<path d="M210 74l-24-30" stroke="#fff" stroke-width="1.5" stroke-dasharray="3 3"/><path d="M178 26l16 4 4 16-16-4z" fill="#ff7a66"/>
</svg>`;
const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true"><ellipse cx="20" cy="22" rx="17" ry="5" fill="none" stroke="#ff7a66" stroke-width="3"/><circle cx="20" cy="20" r="10" fill="#ffc94a"/><path d="M3 22a17 5 0 0 0 34 0" fill="none" stroke="#ff7a66" stroke-width="3"/></svg>`;

function shell() {
  const c = child();
  $('#top').innerHTML = `<div class="bar"><div class="brand">${LOGO}LittleVerse</div>
    ${S.children.length ? `<select id="pick" aria-label="Choose child">${S.children.map(k => `<option value="${esc(k.id)}" ${k.id === c?.id ? 'selected' : ''}>${esc(k.name)}</option>`).join('')}<option value="+">Add a child…</option></select>` : ''}</div>`;
  $('#tabs').innerHTML = `<div class="in">${VIEWS.map(([id, t]) => `<a href="#${id}" ${id === view ? 'aria-current="page"' : ''}>${t}</a>`).join('')}</div>`;
  $('#tabs').hidden = !S.children.length;
  const pick = $('#pick');
  if (pick) pick.onchange = () => { if (pick.value === '+') { childForm(); pick.value = c.id; } else { S.active = pick.value; persist(); render(); } };
}

function render() {
  shell();
  const m = $('#main');
  if (!D.ok) { m.innerHTML = `<div class="wrap empty"><h2>The curriculum data didn't load</h2><p>Open LittleVerse from its own folder or web address so it can read its data files.</p></div>`; return; }
  if (!S.children.length) return welcome();
  ({ today, week, library, growth, interests, books, more }[view] || today)();
  window.scrollTo?.({ top: 0 });
}

function welcome() {
  $('#main').innerHTML = `<div class="hero"><div class="wrap"><div><h1>A little universe of everyday learning</h1>
  <p>LittleVerse turns a research-informed curriculum for ages 1 to 18 into a short, balanced plan for each day: moving, thinking, creating, reading, feelings and life skills, with plenty of free play.</p>
  <p>It works offline, needs no account, and keeps everything on this device.</p>
  <button class="primary" id="start">Add your child</button></div>${PLANET}</div></div>
  <div class="wrap"><section class="grid">${[
    ['Short, balanced days', 'A small, flexible plan each day, sized for their age, with free play, sleep and family time protected first.'],
    ['Adapts to your child', 'Plans follow their age, interests and your feedback. Activities get easier or harder as you tell us how they went.'],
    ['Safety first', 'Every activity shows how much supervision it needs. Milestones are ranges, not deadlines, and nothing here diagnoses or labels a child.'],
  ].map(([t, p]) => `<div class="card"><h3>${t}</h3><p>${p}</p></div>`).join('')}</section></div>`;
  $('#start').onclick = () => childForm();
}

// ---------- Today ----------
function today() {
  const c = child(), plan = buildDay(D, S, c, date, { frozen: true });
  const m = ageMonths(c, date);
  if (!plan) {
    $('#main').innerHTML = `<div class="hero"><div class="wrap"><div><h1>Hello, ${esc(c.name)}</h1><p>LittleVerse starts at age one. ${esc(c.name)} is ${m < 0 ? 'not born yet by this date' : esc(ageText(Math.max(m, 0))) + ' old'}, so for now the best plan is lots of holding, talking, singing and tummy time, guided by your doctor or health visitor.</p></div>${PLANET}</div></div>`;
    return;
  }
  if (date === iso(new Date())) { freeze(S, c, plan); persist(); }
  const st = plan.stage, teen = TEEN(st.id), sIdx = D.stages.indexOf(st), tpl = plan.tpl;
  const doneToday = new Set(S.logs.filter(l => l.child === c.id && l.date === date).map(l => l.act || 'cat:' + l.cat));
  const g = st.guidelines || {}, d = parseISO(date), minimum = D.planning?.minimum_plan || [];
  const q = curiosityFor(st, date);
  const voice = sIdx >= 2 ? (teen ? `${esc(c.name)} leads the plan at this age. Offer these as ideas and support their choices.` : `Let ${esc(c.name)} pick one of three in any block. Tap “Let them choose”.`) : 'Skip, shorten or swap anything if they are tired, unwell or not interested.';
  let cards;
  if (plan.busy) cards = `<div class="card"><span class="slot">A lighter day</span><h3>The minimum plan is enough today</h3><ul>${minimum.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="acts"><button id="unbusy">Back to the full plan</button></div></div>`;
  else if (plan.rest) cards = `<div class="card"><span class="slot">${esc(plan.day.theme)}</span><h3>No planned activities today</h3><p>Rest, family time and free play are part of the plan. ${plan.day.examples && !/no planned/i.test(plan.day.examples) ? esc(plan.day.examples) : ''}</p><ul>${minimum.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="acts"><button id="unrest">Plan a few activities anyway</button></div></div>`;
  else cards = plan.items.map(i => i.a ? actCard(i, doneToday.has(i.a.id), sIdx >= 2) : ideaCard(i, doneToday.has('cat:' + i.cat))).join('');
  $('#main').innerHTML = `<div class="hero"><div class="wrap"><div>
    <div class="row"><button class="ghost" id="prev" aria-label="Previous day" style="color:#fff">‹</button><span>${d.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</span><button class="ghost" id="next" aria-label="Next day" style="color:#fff">›</button>${date !== iso(new Date()) ? '<button class="ghost" id="now" style="color:#fff">Today</button>' : ''}</div>
    <h1>${esc(c.name)}'s day: ${esc(plan.day.theme)}</h1>
    <div class="chips"><span class="chip">${esc(ageText(m))}</span><span class="chip sun">${esc(st.name)}, ages ${esc(st.ages)}</span>${plan.day.outdoor ? '<span class="chip">Outdoor day</span>' : ''}${plan.day.family ? '<span class="chip">Family day</span>' : ''}${plan.devM !== m ? `<span class="chip">Planned for corrected age ${esc(ageText(plan.devM))}</span>` : ''}</div>
    <p>${plan.busy || plan.rest ? 'Free play, sleep and time together come first.' : `About ${plan.used} minutes of guided time, plus free play.`} ${voice}</p>
    ${plan.busy || plan.rest ? '' : `<div class="timebar" aria-hidden="true"><i style="width:${Math.min(100, plan.used / plan.budget * 100)}%"></i></div><span class="meta" style="color:#dfe4ff">${plan.used} of ${plan.budget} minutes${c.minutes ? ' you have' : ' suggested for this age'}</span>`}
  </div>${PLANET}</div></div>
  <div class="wrap">
    <section class="grid">${cards}
      <div class="card"><span class="slot">${PLAY.label}</span><h3>${teen ? 'Unscheduled time, their way' : 'Child-led play, no agenda'}</h3><p>${esc(tpl?.blocks?.find(b => b.block_id === 'free_play')?.examples || `Let ${c.name} choose what to do and how. Boredom is fine; it is where ideas start.`)}</p>${g.physical_activity ? `<p class="meta"><b>Daily movement:</b> ${esc(g.physical_activity)}</p>` : ''}</div>
      ${q ? `<div class="card"><span class="slot">Question of the day · ${esc(q.topic)}</span><h3>${esc(q.question)}</h3>${q.discussion ? `<p>${esc(q.discussion)}</p>` : ''}<p class="meta">Try: ${esc(q.activity)}</p><p class="meta">Wonder together. There's no need to know the answer.</p></div>` : ''}
    </section>
    ${plan.busy || plan.rest ? '' : `<div class="row"><button class="ghost" id="busy">Busy or hard day? Switch to the minimum plan</button></div>`}
    ${tpl ? `<section><h2>How a day can look at ${esc(st.ages)}</h2><p>${esc(tpl.context || '')} ${tpl.planned_total_minutes ? `Planned time: ${esc(tpl.planned_total_minutes)}.` : ''}</p>
      <table class="stack"><thead><tr><th>Part of the day</th><th>Time</th><th>Ideas</th></tr></thead><tbody>${tpl.blocks.map(b => `<tr><td><b>${esc(b.name)}</b></td><td>${esc(b.minutes)}</td><td>${esc(b.examples)}</td></tr>`).join('')}</tbody></table></section>` : ''}
    <section><h2>Healthy day guidelines for ages ${esc(st.ages)}</h2><div class="grid">${Object.entries(g).map(([k, v]) => `<div class="card"><h3>${esc(k.replace(/_/g, ' ').replace(/^./, x => x.toUpperCase()))}</h3><p>${esc(v)}</p></div>`).join('')}</div>
    <p class="meta">From WHO, IAP and AAP guidance. Source details are under More, then References.</p></section>
  </div>`;
  const shift = n => { const x = parseISO(date); x.setDate(x.getDate() + n); date = iso(x); render(); };
  $('#prev').onclick = () => shift(-1); $('#next').onclick = () => shift(1);
  $('#now') && ($('#now').onclick = () => { date = iso(new Date()); render(); });
  const flag = (k, v) => { S[k] ||= {}; if (v) S[k][plan.key] = true; else delete S[k][plan.key]; persist(); render(); };
  $('#busy') && ($('#busy').onclick = () => flag('busy', true));
  $('#unbusy') && ($('#unbusy').onclick = () => flag('busy', false));
  $('#unrest') && ($('#unrest').onclick = () => flag('unrest', true));
  bindCards();
}

function curiosityFor(st, d) {
  const steps = D.curiosity.map(p => ({ topic: p.topic, s: p.steps.find(x => x.stage_id === st.id) })).filter(x => x.s);
  const all = steps.flatMap(x => (x.s.questions || []).map(qq => ({ topic: x.topic, question: qq, activity: x.s.activity, discussion: x.s.discussion })));
  if (!all.length) return null;
  const n = Math.floor(parseISO(d) / 864e5);
  return all[((n % all.length) + all.length) % all.length];
}

function badges(a) {
  return `<div class="chips"><span class="chip">${esc(a.durText)}</span>${a.project ? '<span class="chip sun">Project</span>' : ''}<span class="chip">${SETTING[a.setting]}</span><span class="chip">${esc(a.diffLabel)}</span>${a.supRank >= 4 ? '<span class="chip warn">Adult within reach</span>' : ''}${a.professional ? '<span class="chip warn">Needs a trained adult</span>' : ''}${a.sample ? '<span class="chip">Sample</span>' : ''}</div>`;
}
function actCard(i, done, choose) {
  const a = i.a;
  const vary = i.off > 0 && a.harder ? `<p class="note"><b>Ready for more:</b> ${esc(a.harder)}</p>` : i.off < 0 && a.easier ? `<p class="note"><b>Start gently:</b> ${esc(a.easier)}</p>` : '';
  return `<div class="card ${done ? 'done' : ''}"><span class="slot">${esc(i.slot.label)} · ${esc(catName(a.cat))}</span><h3>${done ? '✓ ' : ''}${esc(a.name)}</h3>
  <p>${esc(a.objective)}</p>${badges(a)}${vary}${i.why?.length ? `<p class="meta">Picked because ${esc(i.why[0])}.</p>` : ''}
  <div class="acts"><button data-open="${esc(a.id)}">Open</button><button class="primary" data-done="${esc(a.id)}">${done ? 'Add feedback' : 'We did it'}</button>${done ? '' : `${choose ? `<button class="ghost" data-choose="${esc(i.slot.id)}">Let them choose</button>` : ''}<button class="ghost" data-swap="${esc(i.slot.id)}" data-act="${esc(a.id)}">Swap</button>`}</div></div>`;
}
function ideaCard(i, done) {
  return `<div class="card idea ${done ? 'done' : ''}"><span class="slot">${esc(i.slot.label)} · ${esc(catName(i.cat))}</span><h3>${done ? '✓ ' : ''}${esc(i.focus)}</h3>
  <p>${esc(i.objective)}</p><p class="meta">A short idea from the learning path. Five minutes of play or talk around it is plenty.</p>
  <div class="acts"><button class="primary" data-idea="${esc(i.cat)}">We did something</button></div></div>`;
}
function bindCards() {
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => detail(b.dataset.open));
  document.querySelectorAll('[data-done]').forEach(b => b.onclick = () => feedback({ act: b.dataset.done }));
  document.querySelectorAll('[data-idea]').forEach(b => b.onclick = () => feedback({ cat: b.dataset.idea }));
  document.querySelectorAll('[data-swap]').forEach(b => b.onclick = () => { swap(S, child(), date, b.dataset.swap, b.dataset.act); persist(); render(); });
  document.querySelectorAll('[data-choose]').forEach(b => b.onclick = () => choose(b.dataset.choose));
}
function choose(slotId) {
  const c = child(), opts = choicesFor(D, S, c, date, slotId);
  sheet(`<button class="x ghost" data-close>Close</button><h2>${esc(c.name)} chooses</h2><p>Read these out and let ${esc(c.name)} pick one.</p>
  <div class="grid">${opts.map(r => `<div class="card"><h3>${esc(r.a.name)}</h3><p>${esc(r.a.objective)}</p>${badges(r.a)}<div class="acts"><button class="primary" data-pick="${esc(r.a.id)}">This one</button><button data-see="${esc(r.a.id)}">Open</button></div></div>`).join('')}</div>`, (s, close) => {
    s.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => { setPick(S, c, date, slotId, b.dataset.pick); persist(); close(); render(); });
    s.querySelectorAll('[data-see]').forEach(b => b.onclick = () => { close(); detail(b.dataset.see); });
  });
}

// ---------- Activity detail ----------
function sheet(html, after) {
  const s = document.createElement('div'); s.className = 'sheet'; s.innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { s.remove(); document.removeEventListener('keydown', esc_); };
  const esc_ = e => e.key === 'Escape' && close();
  s.onclick = e => { if (e.target === s || e.target.closest('[data-close]')) close(); };
  document.addEventListener('keydown', esc_);
  document.body.append(s); s.querySelector('button, input, select')?.focus();
  after?.(s, close); return close;
}
function detail(id) {
  const a = D.act[id]; if (!a) return;
  const objs = a.objIds.map(o => D.obj[o]).filter(Boolean);
  const refs = a.refIds.map(r => D.ref[r]).filter(Boolean);
  const nexts = a.nextIds.map(n => D.act[n]).filter(Boolean);
  const ages = a.ageLabel || `${Math.floor(a.minM / 12)}–${Math.floor(a.maxM / 12)} years`;
  sheet(`<button class="x ghost" data-close aria-label="Close">Close</button>
  <span class="chip sun">${esc(catName(a.cat))}</span><h2 style="margin-top:10px">${esc(a.name)}</h2>
  <div class="chips"><span class="chip">Ages ${esc(ages)}</span><span class="chip">${esc(a.durText)}</span><span class="chip">${esc(a.diffLabel)}</span><span class="chip">${SETTING[a.setting]}</span><span class="chip">${GROUP[a.grouping]}</span><span class="chip" title="${esc(D.standards?.evidence_labels?.[a.evidence] || '')}">${esc(EVIDENCE[a.evidence] || a.evidence)}</span>${a.sample ? '<span class="chip">Sample activity</span>' : ''}</div>
  <p class="sup s${a.supRank}" style="margin-top:14px">Supervision: ${esc(a.supLabel)}</p>
  ${a.professional ? '<p class="sup s5">This one needs a trained instructor or coach, or is a task for the parent only.</p>' : ''}
  <h3>What it builds</h3><p>${esc(a.objective)}</p>
  ${a.why ? `<h3>Why it matters</h3><p>${esc(a.why)}</p>` : ''}
  <h3>How to do it</h3><ol class="steps">${a.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
  <h3>You need</h3><p>${a.materials.length ? a.materials.map(esc).join(', ') : 'Nothing special'}</p>
  ${a.benefits.length ? `<h3>What it helps with</h3><p>${a.benefits.map(esc).join(', ')}</p>` : ''}
  ${a.safety ? `<h3>Safety</h3><p class="note">${esc(a.safety)}</p>` : ''}
  ${a.easier || a.harder ? `<h3>Make it easier or harder</h3>${a.easier ? `<p><b>Easier:</b> ${esc(a.easier)}</p>` : ''}${a.harder ? `<p><b>Harder:</b> ${esc(a.harder)}</p>` : ''}` : ''}
  ${a.progression ? `<h3>Next steps</h3><p>${esc(a.progression)}</p>` : ''}
  ${nexts.length ? `<div class="chips">${nexts.map(n => `<button class="chip" data-go="${esc(n.id)}">${esc(n.name)}</button>`).join('')}</div>` : ''}
  ${objs.length ? `<details><summary>Learning objectives this supports</summary><ul>${objs.map(o => `<li>${esc(o.text)}</li>`).join('')}</ul></details>` : ''}
  ${refs.length ? `<details><summary>Sources</summary><ul>${refs.map(r => `<li>${esc(r.publisher)}: ${esc(r.title)} (${esc(r.date)})</li>`).join('')}</ul></details>` : ''}
  <div class="row" style="margin-top:16px">${child() ? `<button class="primary" data-did>We did it</button>` : ''}<button data-close>Close</button></div>`,
  (s, close) => {
    s.querySelector('[data-did]')?.addEventListener('click', () => { close(); feedback({ act: id }); });
    s.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { close(); detail(b.dataset.go); });
  });
}

// ---------- Feedback ----------
function feedback({ act, cat }) {
  const c = child(), a = act && D.act[act];
  const f = { enjoy: 0, fit: '', done: '', sig: { choose: 0, enjoy: 0, persist: 0, improve: 0, create: 0 } };
  const signals = D.talent?.signals || [];
  const seg = (id, pairs) => `<div class="faces" id="${id}">${pairs.map(([k, t]) => `<button data-v="${k}" aria-pressed="false">${t}</button>`).join('')}</div>`;
  sheet(`<button class="x ghost" data-close>Cancel</button><h2>How did it go?</h2><p class="meta">${esc(a ? a.name : catName(cat))} with ${esc(c.name)}</p>
  <label>How much did ${esc(c.name)} enjoy it?</label>${seg('fe', Object.entries(ENJOY))}
  <label>How was the challenge?</label>${seg('ff', Object.entries(FIT))}
  <label>Did you finish it?</label>${seg('fd', [['yes', 'Yes'], ['partly', 'Partly'], ['no', 'Not this time']])}
  ${signals.length ? `<details style="margin-top:12px"><summary>Interest signals (optional, 30 seconds)</summary><p class="meta">What did you notice? Over months, these show what ${esc(c.name)} is drawn to.</p>
  ${signals.map(sg => `<div class="objrow"><span><b>${esc(sg.name)}</b><br><span class="meta">${esc(sg.description)}</span></span><div class="tri" data-sig="${esc(sg.id)}">${['Not seen', 'A little', 'Clearly', 'Strongly'].map((t, i) => `<button data-v="${i}" aria-pressed="${i === 0}">${t}</button>`).join('')}</div></div>`).join('')}</details>` : ''}
  <label for="fn">Anything to remember? (optional)</label><textarea id="fn" placeholder="What they said, what they liked, what to change next time"></textarea>
  <p class="meta">This only shapes future plans. It isn't a test, and one day never says much about a child.</p>
  <div class="row"><button class="primary" id="fs">Save</button><button data-close>Cancel</button></div>`, (s, close) => {
    const tog = (box, set) => s.querySelectorAll(`#${box} button`).forEach(b => b.onclick = () => { s.querySelectorAll(`#${box} button`).forEach(x => x.setAttribute('aria-pressed', x === b)); set(b.dataset.v); });
    tog('fe', v => f.enjoy = +v); tog('ff', v => f.fit = v); tog('fd', v => f.done = v);
    s.querySelectorAll('[data-sig]').forEach(row => row.querySelectorAll('button').forEach(b => b.onclick = () => { row.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b)); f.sig[row.dataset.sig] = +b.dataset.v; }));
    s.querySelector('#fs').onclick = () => {
      const enjoy = f.enjoy || 2;
      if (!Object.values(f.sig).some(Boolean)) f.sig.enjoy = enjoy - 1 + (enjoy === 3 ? 1 : 0);
      S.logs.push({ id: store.uid(), child: c.id, act: act || null, cat: a ? a.cat : cat, date, enjoy, fit: f.fit || 'right', done: f.done || 'yes', sig: f.sig, note: s.querySelector('#fn').value.trim(), at: new Date().toISOString() });
      persist(); close(); render();
      const off = levelOffset(S, c, a ? a.cat : cat, D);
      toast(off > 0 ? 'Saved. Next time, try the harder version.' : off < 0 ? 'Saved. Next time, start with the easier version.' : 'Saved');
    };
  });
}

// ---------- Child form ----------
function childForm(edit) {
  const k = edit || { name: '', birth: '', interests: [], minutes: 0, noMaterials: false, group: '', notes: '', pretermWeeks: 0, fullAttention: true, hideMilestones: false, languages: '' };
  const ym = k.birth ? k.birth.slice(0, 7) : '';
  sheet(`<button class="x ghost" data-close>Cancel</button><h2>${edit ? 'Edit ' + esc(k.name) : 'Add a child'}</h2>
  <label for="cn">Name or nickname</label><input id="cn" value="${esc(k.name)}" autocomplete="off">
  <label for="cb">Month and year of birth</label><input id="cb" type="month" value="${esc(ym)}" max="${iso(new Date()).slice(0, 7)}">
  <label for="cp">Born early? Weeks early (optional)</label><input id="cp" type="number" min="0" max="16" inputmode="numeric" value="${k.pretermWeeks || ''}" placeholder="0">
  <p class="meta">Until age two, plans use corrected age, as doctors usually do.</p>
  <label>What do they enjoy already? (optional)</label><div class="chips" id="ci">${D.categories.map(c => `<button class="chip" data-v="${esc(c.id)}" aria-pressed="${k.interests.includes(c.id)}">${esc(c.name)}</button>`).join('')}</div>
  <label for="cm">Time you usually have for guided activities each day</label><select id="cm"><option value="0">Suggested for their age</option>${[10, 15, 20, 30, 45, 60, 90].map(n => `<option value="${n}" ${k.minutes === n ? 'selected' : ''}>${n} minutes</option>`).join('')}</select>
  <label for="cl">Languages at home (optional)</label><input id="cl" value="${esc(k.languages || '')}" placeholder="For example: Malayalam, English">
  <label class="check"><input type="checkbox" id="cf" ${k.fullAttention !== false ? 'checked' : ''}> An adult can usually give full attention (needed for water, heat and toddler climbing)</label>
  <label class="check"><input type="checkbox" id="cx" ${k.noMaterials ? 'checked' : ''}> Prefer activities that need few materials</label>
  <label class="check"><input type="checkbox" id="cg" ${k.group === 'solo' ? 'checked' : ''}> Usually just us, so skip group-only activities</label>
  <label class="check"><input type="checkbox" id="ch" ${k.hideMilestones ? 'checked' : ''}> Hide milestone checklists</label>
  <label for="cno">Anything that helps you plan (optional)</label><textarea id="cno" placeholder="For example: loves dinosaurs, uses a wheelchair, sensitive to loud sounds">${esc(k.notes)}</textarea>
  <p class="meta">Stays on this device. LittleVerse never diagnoses, and plans adapt to each child.</p>
  <p id="cerr" class="sup s4" hidden></p>
  <div class="row"><button class="primary" id="csave">Save</button>${edit ? '<button class="ghost" id="cdel">Remove</button>' : ''}</div>`, (s, close) => {
    s.querySelectorAll('#ci button').forEach(b => b.onclick = () => b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'));
    s.querySelector('#csave').onclick = () => {
      const name = s.querySelector('#cn').value.trim(), b = s.querySelector('#cb').value, err = s.querySelector('#cerr');
      if (!name || !/^\d{4}-\d{2}$/.test(b)) { err.hidden = false; err.textContent = 'Please add a name and the month and year of birth.'; return; }
      Object.assign(k, { name, birth: b + '-01', pretermWeeks: Math.max(0, Math.min(16, +s.querySelector('#cp').value || 0)), interests: [...s.querySelectorAll('#ci [aria-pressed=true]')].map(x => x.dataset.v), minutes: +s.querySelector('#cm').value,
        languages: s.querySelector('#cl').value.trim(), fullAttention: s.querySelector('#cf').checked, noMaterials: s.querySelector('#cx').checked, group: s.querySelector('#cg').checked ? 'solo' : '', hideMilestones: s.querySelector('#ch').checked, notes: s.querySelector('#cno').value.trim() });
      if (!edit) { k.id = store.uid(); S.children.push(k); }
      S.active = k.id; persist(); close(); view = 'today'; location.hash = 'today'; render();
    };
    s.querySelector('#cdel')?.addEventListener('click', () => {
      const btn = s.querySelector('#cdel');
      if (btn.dataset.sure) { S.children = S.children.filter(x => x.id !== k.id); S.logs = S.logs.filter(l => l.child !== k.id); S.books = S.books.filter(l => l.child !== k.id); delete S.marks[k.id]; if (S.levels) delete S.levels[k.id]; S.active = S.children[0]?.id || null; persist(); close(); render(); }
      else { btn.dataset.sure = 1; btn.textContent = `Remove ${k.name} and all their history`; }
    });
  });
}

// ---------- Week ----------
function week() {
  const c = child(), dates = weekDates(date), now = iso(new Date());
  const plans = dates.map(d => buildDay(D, S, c, d, { frozen: true })).filter(Boolean);
  if (!plans.length) { $('#main').innerHTML = `<div class="wrap"><h1>${esc(c.name)}'s week</h1><p>Weekly plans begin at age one.</p></div>`; return; }
  const st = plans[0].stage, win = coverageDays(st);
  const from = new Date(); from.setDate(from.getDate() - win);
  const recent = new Set(S.logs.filter(l => l.child === c.id && l.date >= iso(from)).map(l => D.act[l.act]?.cat || l.cat));
  const planned = new Set(plans.flatMap(p => p.items.map(i => i.a?.cat || i.cat)));
  const stale = D.categories.filter(k => !recent.has(k.id) && !planned.has(k.id));
  const outdoor = plans.filter(p => p.day.outdoor).length + plans.flatMap(p => p.items).filter(i => i.a?.setting === 'outdoor').length;
  $('#main').innerHTML = `<div class="wrap"><h1>${esc(c.name)}'s week</h1>
  <p>Each day has a light focus from the curriculum's weekly plan for ages ${esc(st.ages)}. ${TEEN(st.id) ? `At this age ${esc(c.name)} can plan most of the week, with you as support.` : D.stages.indexOf(st) >= 3 ? `${esc(c.name)} can plan part of the week.` : ''}</p>
  <div class="row"><button id="wp">‹ Last week</button><button id="wn">Next week ›</button></div>
  <section class="week">${plans.map(p => `<div class="day ${p.date === now ? 'today' : ''}"><b>${esc(p.day.name)}</b> <span class="meta">${parseISO(p.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
    <div class="chips" style="margin:6px 0"><span class="chip sun">${esc(p.day.theme)}</span>${p.day.outdoor ? '<span class="chip">Outdoors</span>' : ''}${p.day.family ? '<span class="chip">Family</span>' : ''}</div>
    ${p.rest || p.busy ? `<p class="meta">${p.busy ? 'Minimum plan' : 'No planned activities. Rest and free play.'}</p>` : `<ul>${p.items.map(i => `<li>${esc(i.a ? i.a.name : i.focus)}</li>`).join('')}<li>Free play</li></ul><p class="meta">About ${p.used} guided minutes</p>`}
    ${p.day.examples && !p.rest ? `<p class="meta">Idea: ${esc(p.day.examples)}</p>` : ''}<button data-day="${p.date}">Open day</button></div>`).join('')}</section>
  <section><h2>Balance</h2><p>Over the last ${win === 14 ? 'two weeks' : 'month'} and this week's plan, ${esc(c.name)} reaches <b>${D.categories.length - stale.length} of ${D.categories.length}</b> areas, with about <b>${outdoor}</b> outdoor experiences this week.</p>
  ${stale.length ? `<p>Not touched lately, if you want to mix things up:</p><div class="chips">${stale.slice(0, 16).map(k => `<button class="chip" data-cat="${esc(k.id)}">${esc(k.name)}</button>`).join('')}</div>` : ''}
  ${D.planning?.weekly_rules ? `<details style="margin-top:14px"><summary>How weeks are balanced</summary><ul>${D.planning.weekly_rules.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}
  <p class="meta">Days ahead can change as you give feedback. A day becomes fixed once it starts.</p></section></div>`;
  const shift = n => { const x = parseISO(date); x.setDate(x.getDate() + n); date = iso(x); render(); };
  $('#wp').onclick = () => shift(-7); $('#wn').onclick = () => shift(7);
  document.querySelectorAll('[data-day]').forEach(b => b.onclick = () => { date = b.dataset.day; go('today'); });
  document.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { lib = { ...lib, cat: b.dataset.cat, fits: true }; go('library'); });
}

// ---------- Library ----------
function library() {
  const c = child(), m = c ? devMonths(c, iso(new Date())) : null;
  const sel = (id, label, opts) => `<div><label for="${id}">${label}</label><select id="${id}">${opts.map(([v, t]) => `<option value="${esc(v)}" ${lib[id.slice(1)] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
  $('#main').innerHTML = `<div class="wrap"><h1>Activities</h1>
  <p>${D.activities.length} activities for ages 1 to 18. Each one shows its supervision level and safety notes.</p>
  <div class="filters"><div><label for="lq">Search</label><input id="lq" type="search" value="${esc(lib.q)}" placeholder="Name, skill or material"></div>
  ${sel('lcat', 'Area', [['', 'All areas'], ...D.categories.map(k => [k.id, k.name])])}
  ${sel('lsetting', 'Where', [['', 'Anywhere'], ['indoor', 'Indoors'], ['outdoor', 'Outdoors']])}
  ${sel('lgrouping', 'Who', [['', 'Anyone'], ['individual', 'One child'], ['group', 'Group']])}
  ${sel('ldur', 'Time', [['', 'Any length'], ['10', 'Up to 10 min'], ['20', 'Up to 20 min'], ['30', 'Up to 30 min']])}
  ${sel('ldiff', 'Level', [['', 'Any level'], ['1', 'Easy'], ['2', 'Moderate'], ['3', 'Challenging']])}
  ${sel('lsup', 'Supervision', [['', 'Any'], ['low', 'Light supervision only']])}
  ${c ? `<div><label>&nbsp;</label><label class="check" style="margin:0"><input type="checkbox" id="lfits" ${lib.fits ? 'checked' : ''}> Right for ${esc(c.name)}'s age</label></div>` : ''}</div>
  <div id="lres"></div></div>`;
  const draw = () => {
    const q = lib.q.toLowerCase();
    const list = D.activities.filter(a => (!lib.fits || m == null || (m >= a.minM - 3 && m <= a.maxM + 3)) && (!lib.cat || a.cat === lib.cat) && (!lib.setting || a.setting === lib.setting || a.setting === 'either')
      && (!lib.grouping || a.grouping === lib.grouping || a.grouping === 'either') && (!lib.dur || a.dMin <= +lib.dur) && (!lib.diff || a.diff === +lib.diff) && (!lib.sup || a.supRank <= 3)
      && (!q || [a.name, a.objective, a.why, catName(a.cat), ...a.materials].join(' ').toLowerCase().includes(q)));
    $('#lres').innerHTML = list.length ? `<p class="meta">${list.length} found</p><div class="grid">${list.map(a => `<div class="card"><span class="slot">${esc(catName(a.cat))} · ages ${esc(a.ageLabel || Math.floor(a.minM / 12) + '–' + Math.floor(a.maxM / 12) + 'y')}</span><h3>${esc(a.name)}</h3><p>${esc(a.objective)}</p>${badges(a)}<div class="acts"><button data-open="${esc(a.id)}">Open</button></div></div>`).join('')}</div>`
      : `<div class="empty"><p>No activities match yet. Try fewer filters${lib.fits ? ', or show all ages' : ''}.</p></div>`;
    document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => detail(b.dataset.open));
  };
  $('#lq').oninput = e => { lib.q = e.target.value; draw(); };
  for (const k of ['cat', 'setting', 'grouping', 'dur', 'diff', 'sup']) $('#l' + k).onchange = e => { lib[k] = e.target.value; draw(); };
  $('#lfits') && ($('#lfits').onchange = e => { lib.fits = e.target.checked; draw(); });
  draw();
}

// ---------- Growth ----------
function growth() {
  const c = child(), m = devMonths(c, iso(new Date())), st = stageFor(D, m);
  if (!st) { $('#main').innerHTML = `<div class="wrap"><h1>Growth</h1><p>This section begins at age one.</p></div>`; return; }
  const tabs = [['age', 'This age'], ['paths', 'Learning paths'], ['moments', 'Real-life moments'], ['curious', 'Curiosity'], ['history', 'History']];
  const list = (t, xs, intro = '') => xs?.length ? `<section><h2>${t}</h2>${intro}<ul>${xs.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : '';
  let body = '';
  if (growTab === 'age') {
    body = `<section><p>${esc(st.overview)}</p><p class="meta">${esc(st.nep_stage || '')}</p></section>
    <section><h2>What children typically develop at ${esc(st.ages)}</h2><table class="stack"><thead><tr><th>Area</th><th>Typical development</th></tr></thead><tbody>${Object.entries(st.domains || {}).map(([k, v]) => `<tr><td><b>${esc(k.replace(/_/g, ' ').replace(/^./, x => x.toUpperCase()))}</b></td><td>${esc(v)}</td></tr>`).join('')}</tbody></table></section>
    ${c.hideMilestones ? '<p class="meta">Milestone checklists are hidden for this child. You can show them again under More.</p>' : `<section><h2>Things many children do around this age</h2><p class="note">These are common markers, not deadlines. Children reach them at different times, and prematurity, disability, several home languages and temperament all change the timing. If something worries you, talk to your doctor or the child's teacher. A missed item is a reason for a conversation, never a label.</p>
    ${(st.milestones || []).map(g => `<details><summary>Around ${esc(g.age)}</summary><ul>${g.items.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')}</section>`}
    ${list('What helps most now', st.parents_encourage)}${list('Good activities for this age', st.suitable_activities)}${list('Skills that grow gradually', st.skills_improving)}
    ${list('Not fair to expect yet', st.inappropriate_expectations)}${list('Noticing interests and strengths', st.recognizing_interests)}
    ${list('When to talk to a doctor or specialist', st.talk_to_professional, '<p>Raise these early with someone who knows children well. Early support helps, and asking is never an overreaction.</p>')}`;
  } else if (growTab === 'paths') {
    pathCat ||= (c.interests?.[0] || D.paths[0]?.category_id);
    const lp = D.path[pathCat], pr = progression(D, S, c, pathCat, st), L = pr.L, ageIdx = D.stages.indexOf(st);
    const step = lp?.steps[L], marks = S.marks[c.id] ||= {};
    const ahead = Object.values(S.levels?.[c.id] || {}).filter(v => v > 0).length;
    const card = pr.rule === 'up' ? `<div class="card"><h3>Ready for the next level in ${esc(catName(pathCat))}?</h3><p>Recent activities felt right or easy, and you've marked at least half of this level's goals. Moving up brings in activities from the next level.</p><div class="acts"><button class="primary" data-lv="1">Move up a level</button><button data-lv="0">Not yet</button></div></div>`
      : pr.rule === 'back' ? `<div class="card"><h3>Building foundations in ${esc(catName(pathCat))}</h3><p>A few recent activities felt hard. Spending a little time on earlier activities often makes the next step easier.</p><div class="acts"><button class="primary" data-lv="-1">Use earlier activities for now</button><button data-lv="0">Keep as is</button></div></div>` : '';
    body = `<label for="pc">Area</label><select id="pc">${D.paths.map(p => `<option value="${esc(p.category_id)}" ${p.category_id === pathCat ? 'selected' : ''}>${esc(catName(p.category_id))}</option>`).join('')}</select>
    ${lp ? `<div class="levels">${lp.steps.map((s, i) => `<div class="${i === L ? 'on' : ''}"><b>Level ${s.level}</b><br>Ages ${esc(D.stage[s.stage_id]?.ages)}<br>${esc(s.focus)}</div>`).join('')}</div>
    <p class="meta">Levels are a direction of travel, not a timetable. A child can be at one level in music and another in reading.</p>
    ${card}${pr.lowEnjoy ? `<p class="note">${esc(c.name)} hasn't enjoyed the last few here. Try a different format, such as a game, outdoors or shorter, and offer it a little less often for a while.</p>` : ''}
    ${L !== ageIdx ? `<p class="note">This path is ${L > ageIdx ? 'ahead of' : 'working on foundations before'} ${esc(c.name)}'s age level. <button class="ghost" data-lv="reset">Return to age level</button></p>` : ''}
    ${ahead > 2 ? `<p class="note">Several paths are ahead of age level. Keep play, sleep and free time protected.</p>` : ''}
    <h2>Level ${step.level}: ${esc(step.focus)}</h2><p>Mark what you notice, whenever you notice it. There is no score.</p>
    ${step.objective_ids.map(id => D.obj[id]).filter(Boolean).map(o => `<div class="objrow"><span>${esc(o.text)}</span><div class="tri">${Object.entries(MARK).map(([k, t]) => `<button data-o="${esc(o.id)}" data-v="${k}" aria-pressed="${marks[o.id] === k}">${t}</button>`).join('')}</div></div>`).join('')}
    <h3 style="margin-top:20px">Signs of progress</h3><ul>${step.progress_indicators.map(x => `<li>${esc(x)}</li>`).join('')}</ul><p class="meta">Basis: ${esc(lp.basis)}</p>
    <button data-cat="${esc(pathCat)}">See activities for this area</button>` : ''}`;
  } else if (growTab === 'moments') {
    const mods = (D.sel?.modules || []).filter(x => x.stage_id === st.id);
    body = `<section><p>Feelings, kindness and good judgement grow through real moments and warm conversations, not lectures. When one of these situations comes up, try the exercise.</p>
    ${D.sel?.principles ? `<details><summary>Principles</summary><ul>${D.sel.principles.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>` : ''}</section>
    <div class="grid">${mods.map(x => `<div class="card"><span class="slot">${esc(x.theme)}</span><h3>${esc(x.situation)}</h3><p>${esc(x.exercise)}</p></div>`).join('')}</div>`;
  } else if (growTab === 'curious') {
    body = `<section><p>Questions to wonder about together, with something to try and something to talk about. Follow ${esc(c.name)}'s questions first.</p></section>
    <div class="grid">${D.curiosity.map(p => { const s = p.steps.find(x => x.stage_id === st.id); return s ? `<div class="card"><span class="slot">${esc(p.topic)}</span><h3>${(s.questions || []).map(esc).join(' ')}</h3><p><b>Try:</b> ${esc(s.activity)}</p>${s.discussion ? `<p class="meta"><b>Talk about:</b> ${esc(s.discussion)}</p>` : ''}</div>` : ''; }).join('')}</div>`;
  } else {
    const logs = S.logs.filter(l => l.child === c.id).slice().reverse();
    body = logs.length ? `<table class="stack"><thead><tr><th>Date</th><th>Activity</th><th>Enjoyed</th><th>Challenge</th><th>Note</th><th></th></tr></thead><tbody>${logs.map(l => `<tr><td>${esc(parseISO(l.date).toLocaleDateString())}</td><td>${esc(D.act[l.act]?.name || 'Idea: ' + catName(l.cat))}</td><td>${ENJOY[l.enjoy]}</td><td>${FIT[l.fit]}</td><td>${esc(l.note)}</td><td><button class="ghost" data-del="${esc(l.id)}">Delete</button></td></tr>`).join('')}</tbody></table>`
      : `<div class="empty"><p>Nothing recorded yet. When you tap “We did it” on an activity, it shows up here.</p></div>`;
  }
  $('#main').innerHTML = `<div class="wrap"><h1>${esc(c.name)}: ${esc(st.name)}</h1><div class="chips">${tabs.map(([id, t]) => `<button class="chip" data-gt="${id}" aria-pressed="${growTab === id}">${t}</button>`).join('')}</div>${body}</div>`;
  document.querySelectorAll('[data-gt]').forEach(b => b.onclick = () => { growTab = b.dataset.gt; render(); });
  $('#pc') && ($('#pc').onchange = e => { pathCat = e.target.value; render(); });
  document.querySelectorAll('[data-o]').forEach(b => b.onclick = () => { const mk = S.marks[c.id]; mk[b.dataset.o] = mk[b.dataset.o] === b.dataset.v ? undefined : b.dataset.v; persist(); render(); });
  document.querySelectorAll('[data-lv]').forEach(b => b.onclick = () => {
    const lv = (S.levels ||= {})[c.id] ||= {};
    if (b.dataset.lv === 'reset') delete lv[pathCat]; else if (b.dataset.lv !== '0') lv[pathCat] = (lv[pathCat] || 0) + +b.dataset.lv;
    else { b.closest('.card')?.remove(); return; }
    persist(); render();
  });
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { S.logs = S.logs.filter(l => l.id !== b.dataset.del); persist(); render(); });
  document.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { lib = { ...lib, cat: b.dataset.cat }; go('library'); });
}

// ---------- Interests ----------
function interests() {
  const c = child(), st = stageFor(D, devMonths(c, iso(new Date()))), T = D.talent || {};
  const trends = interestTrends(D, S, c);
  const tried = new Set(S.logs.filter(l => l.child === c.id).map(l => l.act));
  const TW = { growing: 'Growing', steady: 'Steady', fading: 'Quieter lately' };
  const tasters = st ? (T.taster_map || []).filter(t => t.stage_id === st.id).map(t => ({ dm: trends.find(x => x.id === t.domain_id), ids: t.activity_ids.filter(id => D.act[id] && !tried.has(id)) })).filter(t => t.dm && t.ids.length) : [];
  $('#main').innerHTML = `<div class="wrap"><h1>What ${esc(c.name)} is drawn to</h1>
  <p class="note">Interests show up through wide, repeated, low-pressure experiences, over months. LittleVerse shows a gentle trend only after at least four observations across three different weeks, and never a score or a label. Interests change, and a quieter one is information, not failure.</p>
  <section><h2>Areas so far</h2><table class="stack"><thead><tr><th>Area</th><th>Observations</th><th>Trend</th></tr></thead><tbody>${trends.map(t => `<tr><td><b>${esc(t.name)}</b></td><td>${t.n}</td><td>${t.trend ? TW[t.trend] : t.n ? 'Too early to tell' : 'Not tried yet'}</td></tr>`).join('')}</tbody></table>
  ${trends.some(t => t.trend === 'growing') ? `<p>For growing areas, offer a harder activity, a club, a mentor or a project, while keeping variety elsewhere.</p>` : ''}</section>
  ${tasters.length ? `<section><h2>Tasters to try next</h2><p>One taster per area each ${st && D.stages.indexOf(st) <= 2 ? 'month' : 'term'} keeps the door open.</p><div class="grid">${tasters.map(t => `<div class="card"><span class="slot">${esc(t.dm.name)}</span>${t.ids.slice(0, 2).map(id => `<button class="chip" data-open="${esc(id)}">${esc(D.act[id].name)}</button>`).join(' ')}</div>`).join('')}</div></section>` : ''}
  ${T.signals ? `<section><h2>The five signals to watch</h2><div class="grid">${T.signals.map(s => `<div class="card"><h3>${esc(s.name)}</h3><p>${esc(s.description)}</p><p class="meta">${esc(s.how || '')}</p></div>`).join('')}</div><p class="meta">Rate them after an activity, under “Interest signals” in the feedback form.</p></section>` : ''}
  <section class="grid">${T.parent_dos ? `<div class="card"><h3>Do</h3><ul>${T.parent_dos.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}${T.parent_donts ? `<div class="card"><h3>Avoid</h3><ul>${T.parent_donts.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}</section>
  <section><h2>Interests you picked</h2><div class="chips">${(c.interests || []).map(i => `<span class="chip sun">${esc(catName(i))}</span>`).join('') || '<span class="meta">None yet.</span>'}</div><p><button id="ei">Change interests</button></p></section></div>`;
  document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => detail(b.dataset.open));
  $('#ei').onclick = () => childForm(c);
}

// ---------- Books ----------
function books() {
  const c = child(), m = devMonths(c, iso(new Date())), st = stageFor(D, m);
  if (!st) { $('#main').innerHTML = `<div class="wrap"><h1>Reading</h1><p>Read, sing and talk every day. Book plans begin at age one.</p></div>`; return; }
  const goals = D.readingGoals[st.id], rd = D.path.reading_literature?.steps.find(s => s.stage_id === st.id);
  const recs = D.books.filter(b => b.stage_id === st.id);
  const mine = S.books.filter(b => b.child === c.id).slice().reverse();
  const G = goals ? Object.entries(goals).filter(([k, v]) => k !== 'stage_id' && k !== 'book_types' && typeof v === 'string') : [];
  const readSet = new Set(mine.map(b => b.title.toLowerCase()));
  const guide = b => D.bookGuide[b.id] || { good: b.why, tip: '', themes: [] };
  const growing = new Set(interestTrends(D, S, c).filter(t => t.trend === 'growing').flatMap(t => t.categories));
  const likes = new Set([...(c.interests || []), ...growing]);
  const wk = Math.floor(Date.now() / 6048e5);
  const reasonFor = b => {
    const hit = guide(b).themes.filter(t => likes.has(t) && t !== 'reading_literature');
    if (hit.length) return `It connects to ${c.name}'s interest in ${hit.map(catName).map(x => x.toLowerCase()).slice(0, 2).join(' and ')}.`;
    if (rd) return `It's a good fit for ages ${st.ages}, the stage of ${rd.focus.toLowerCase()}.`;
    return `It is a well-loved choice for ages ${st.ages}.`;
  };
  const score = b => guide(b).themes.filter(t => likes.has(t) && t !== 'reading_literature').length * 2 + (((parseInt(b.id.replace(/\D/g, ''), 10) || 0) * 7 + wk) % 5) / 5;
  const unread = recs.filter(b => !readSet.has(b.title.toLowerCase()));
  const sorted = unread.slice().sort((a, b) => score(b) - score(a)), off = sorted.length ? (bookSkip * 3) % sorted.length : 0;
  const picks = sorted.slice(off).concat(sorted.slice(0, off)).slice(0, 3);
  const next = D.books.filter(b => b.stage_id === D.stages[D.stages.indexOf(st) + 1]?.id).slice(0, 3);
  const themeChips = b => guide(b).themes.filter(t => t !== 'reading_literature').slice(0, 3).map(t => `<span class="chip">${esc(catName(t))}</span>`).join('');
  $('#main').innerHTML = `<div class="wrap"><h1>Reading with ${esc(c.name)}</h1>
  ${rd ? `<p>${esc(rd.focus)}. Reading together often matters more than any single book.</p>` : ''}
  <section><h2>Read next with ${esc(c.name)}</h2>${picks.length ? `<p class="meta">Picked for ages ${esc(st.ages)}${likes.size ? ` and ${esc(c.name)}'s interests` : ''}. New picks appear as you log books you've read.</p>
  <div class="grid">${picks.map((b, n) => `<div class="card"><span class="slot">${n === 0 ? 'Top pick' : 'Also great'} · ${esc(b.type || '')}</span><h3>${esc(b.title)}</h3><p class="meta">${esc(b.author || '')}</p>
    <p><b>Why it's good:</b> ${esc(guide(b).good)}</p><p><b>Good for ${esc(c.name)}:</b> ${esc(reasonFor(b))}</p>${guide(b).tip ? `<p class="note"><b>Reading tip:</b> ${esc(guide(b).tip)}</p>` : ''}
    <div class="chips">${themeChips(b)}</div><div class="acts"><button class="primary" data-read="${esc(b.title)}">We read this</button></div></div>`).join('')}</div>
  ${unread.length > 3 ? '<p><button id="bmore">Show other picks</button></p>' : ''}` : `<p>You've read every book on this age's list. Wonderful! Let ${esc(c.name)} choose freely from the library, or look at the books coming up next.</p>`}</section>
  ${G.length ? `<section><h2>Reading and language goals for ages ${esc(st.ages)}</h2><table class="stack"><thead><tr><th>Area</th><th>Goal</th></tr></thead><tbody>${G.map(([k, v]) => `<tr><td><b>${esc(k.replace(/_/g, ' ').replace(/^./, x => x.toUpperCase()))}</b></td><td>${esc(v)}</td></tr>`).join('')}</tbody></table>
  ${goals.book_types ? `<p>Good kinds of books now:</p><div class="chips">${goals.book_types.map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>` : ''}</section>` : ''}
  <section><h2>All books for ages ${esc(st.ages)}</h2><p class="meta">Easy to find in India and internationally. Libraries and second-hand shops are great sources.${c.languages ? ` Look for books in ${esc(c.languages)} too.` : ''}</p>
  <div class="grid">${recs.map(b => `<div class="card ${readSet.has(b.title.toLowerCase()) ? 'done' : ''}"><span class="slot">${esc(b.type || '')}</span><h3>${readSet.has(b.title.toLowerCase()) ? '✓ ' : ''}${esc(b.title)}</h3><p class="meta">${esc(b.author || '')}</p><p>${esc(guide(b).good)}</p>${b.note ? `<p class="meta">${esc(b.note)}</p>` : ''}<div class="chips">${themeChips(b)}</div>${readSet.has(b.title.toLowerCase()) ? '' : `<div class="acts"><button data-read="${esc(b.title)}">We read this</button></div>`}</div>`).join('')}</div></section>
  ${next.length ? `<section><h2>Coming up next</h2><p class="meta">For when ${esc(c.name)} is ready, often around ages ${esc(D.stages[D.stages.indexOf(st) + 1].ages)}. There's no rush.</p><div class="grid">${next.map(b => `<div class="card"><h3>${esc(b.title)}</h3><p class="meta">${esc(b.author || '')}</p><p>${esc(guide(b).good)}</p></div>`).join('')}</div></section>` : ''}
  <section><h2>Our reading log</h2><div class="filters"><div><label for="bt">Book</label><input id="bt" placeholder="Title"></div><div><label for="bw">How</label><select id="bw"><option>Read together</option><option>Read aloud to them</option><option>Read alone</option><option>Audiobook</option></select></div><div><label>&nbsp;</label><button class="primary" id="ba">Add</button></div></div>
  ${mine.length ? `<table class="stack"><thead><tr><th>Date</th><th>Book</th><th>How</th><th></th></tr></thead><tbody>${mine.map(b => `<tr><td>${esc(parseISO(b.date).toLocaleDateString())}</td><td>${esc(b.title)}</td><td>${esc(b.how)}</td><td><button class="ghost" data-bd="${esc(b.id)}">Delete</button></td></tr>`).join('')}</tbody></table>` : '<p class="meta">Books you read together appear here.</p>'}</section></div>`;
  const add = (t, how) => { S.books.push({ id: store.uid(), child: c.id, title: t, how, date: iso(new Date()) }); persist(); render(); toast('Added to the reading log'); };
  $('#ba').onclick = () => { const t = $('#bt').value.trim(); if (t) add(t, $('#bw').value); };
  $('#bmore') && ($('#bmore').onclick = () => { bookSkip++; render(); });
  document.querySelectorAll('[data-read]').forEach(b => b.onclick = () => add(b.dataset.read, 'Read together'));
  document.querySelectorAll('[data-bd]').forEach(b => b.onclick = () => { S.books = S.books.filter(x => x.id !== b.dataset.bd); persist(); render(); });
}

// ---------- More ----------
function agesFit(str, m) {
  if (/all/i.test(str)) return true;
  const r = String(str).match(/(\d+)\s*-\s*(\d+)/); if (!r) return true;
  return m >= +r[1] * 12 && m <= +r[2] * 12 + 11;
}
function more() {
  const c = child(), m = c ? ageMonths(c, iso(new Date())) : 0, SS = D.standards || {};
  const guides = D.safety.filter(g => agesFit(g.ages, m));
  $('#main').innerHTML = `<div class="wrap"><h1>More</h1>
  <section><h2>Children</h2><div class="grid">${S.children.map(k => `<div class="card"><h3>${esc(k.name)}</h3><p class="meta">${esc(ageText(Math.max(0, ageMonths(k, iso(new Date())))))}</p><button data-edit="${esc(k.id)}">Edit</button></div>`).join('')}<div class="card"><h3>Another child</h3><button class="primary" id="add">Add a child</button></div></div></section>
  <section><h2>Safety at home for ${esc(c?.name || 'your child')}</h2><p>Guidance that fits ${esc(c?.name || 'this')} age, from WHO, AAP and other health bodies.</p>
  ${guides.map(g => `<details><summary>${esc(g.area)}</summary><p>${esc(g.text)}</p></details>`).join('')}</section>
  ${SS.supervision_levels ? `<section><h2>Supervision levels</h2><table class="stack"><thead><tr><th>Level</th><th>What it means</th></tr></thead><tbody>${SS.supervision_levels.map(x => `<tr><td><b>${esc(x.id.replace(/^./, y => y.toUpperCase()))}</b></td><td>${esc(x.rule)}</td></tr>`).join('')}</tbody></table></section>` : ''}
  ${SS.professional_guidance ? `<section><h2>Who to talk to</h2><ul>${SS.professional_guidance.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
  <section><h2>What LittleVerse never does</h2><ul>${(SS.never || ['Diagnose, label or compare children.']).map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>
  ${SS.evidence_labels ? `<section><h2>Evidence labels on activities</h2><ul>${Object.values(SS.evidence_labels).map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>` : ''}
  <section><h2>Your data</h2><p>Everything stays in this browser on this device${store.isPersistent() ? '' : '. This browser is not letting LittleVerse save right now, so changes last only until you close it'}. Copy a backup to keep it safe or move it to another device.</p>
  <div class="row"><button id="bk">Copy backup</button></div><label for="rs">Restore from a backup</label><textarea id="rs" placeholder="Paste a backup here"></textarea><div class="row" style="margin-top:8px"><button id="rb">Restore</button></div><p id="rmsg" class="meta"></p></section>
  <section><h2>Curriculum</h2><p>${D.stages.length} stages, ${D.categories.length} areas, ${D.objectives.length} objectives, ${D.paths.length} learning paths, ${D.activities.length} activities and ${D.books.length} books.</p></section>
  <section><h2>References</h2><div class="scroll"><table class="stack"><thead><tr><th>Source</th><th>Date</th><th>Link</th></tr></thead><tbody>${D.references.map(r => `<tr><td>${esc(r.publisher)}: ${esc(r.title)}</td><td>${esc(r.date)}</td><td>${/^https:\/\//.test(r.url || '') ? `<a href="${esc(r.url)}" target="_blank" rel="noopener">Open</a>` : ''}</td></tr>`).join('')}</tbody></table></div></section></div>`;
  document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => childForm(S.children.find(k => k.id === b.dataset.edit)));
  $('#add').onclick = () => childForm();
  $('#bk').onclick = () => navigator.clipboard?.writeText(JSON.stringify(S)).then(() => toast('Backup copied. Paste it somewhere safe.'), () => toast("Copying isn't allowed here."));
  $('#rb').onclick = () => {
    try { const o = JSON.parse($('#rs').value); if (!Array.isArray(o.children)) throw 0; store.replaceAll(o); S = store.load(); render(); toast('Restored'); }
    catch { $('#rmsg').textContent = "That doesn't look like a LittleVerse backup."; }
  };
}

function go(v) { if (location.hash !== '#' + v) location.hash = v; else { view = v; render(); } }
function route() { const h = location.hash.slice(1); view = VIEWS.some(([id]) => id === h) ? h : 'today'; render(); }

async function start() {
  $('#main').innerHTML = '<div class="wrap empty"><p>Loading the curriculum…</p></div>';
  D = await loadData(); S = store.load();
  const hot = window.claude?.hot;
  hot?.snapshot?.(() => ({ view, date, growTab, pathCat }));
  const boot = d => { if (d?.date) ({ date, growTab, pathCat } = { date: d.date, growTab: d.growTab || 'age', pathCat: d.pathCat || null }); route(); };
  addEventListener('hashchange', route);
  hot?.ready ? hot.ready(boot) : boot(hot?.data);
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
start();
}
