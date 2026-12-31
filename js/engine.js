// Personalization and planning, following the curriculum's Part 10 rules (data/personalization_rules.json)
// and Part 9 templates (data/daily_plans.json, data/weekly_plans.json, data/planning_rules.json).

export const SLOTS = [
  { id: 'move', block: 'physical', label: 'Move', cats: ['physical_motor', 'sports_fitness', 'dance_movement'] },
  { id: 'think', block: 'intellectual', label: 'Think and wonder', cats: ['cognitive', 'critical_thinking', 'mathematics', 'science', 'technology_engineering', 'coding_ai', 'astronomy', 'world_knowledge', 'general_knowledge', 'learning_skills', 'financial_literacy'] },
  { id: 'create', block: 'creative', label: 'Create', cats: ['creativity_art', 'music', 'dance_movement'] },
  { id: 'words', block: 'reading_language', label: 'Read and talk', cats: ['reading_literature', 'language_communication', 'leadership_confidence'] },
  { id: 'connect', block: 'emotional_social', label: 'Feelings and people', cats: ['emotional_intelligence', 'morality_values', 'social_skills', 'mental_wellbeing', 'personal_safety', 'culture_heritage', 'citizenship_service'] },
  { id: 'life', block: 'practical_life', label: 'Life skills', cats: ['practical_life', 'nutrition', 'sleep_routines', 'health_body', 'digital_media', 'nature_environment', 'career_purpose', 'financial_literacy'] },
];
export const PLAY = { id: 'play', block: 'free_play', label: 'Free play', cats: ['free_play', 'nature_environment'] };
const MUST = ['move', 'words'];                       // always planned (with free play)
const FALLBACK_BUDGET = { S1: 45, S2: 45, S3: 30, S4: 30, S5: 45, S6: 45 };
export const TEEN = s => s === 'S5' || s === 'S6';

const DEFAULT_WEEK = [
  { day: 'Monday', focus: 'Move and make' }, { day: 'Tuesday', focus: 'Wonder and science' }, { day: 'Wednesday', focus: 'Repeat favourites' },
  { day: 'Thursday', focus: 'Words and stories' }, { day: 'Friday', focus: 'Hands and home' }, { day: 'Saturday', focus: 'Family outing', outdoor: true, family: true },
  { day: 'Sunday', focus: 'Rest and free play', family: true, examples: 'No planned activities' }];
const KEYS = [[/move|sport|physical|active|fitness|outdoor play|play outside|dance/i, 'move'], [/book|read|language|word|story|stories|talk|debate|writ|speak/i, 'words'],
  [/art|music|creat|make|craft|dance|design/i, 'create'], [/science|nature|wonder|math|number|space|tech|cod|engineer|puzzle|think|world|history|curio|money|project|stem/i, 'think'],
  [/feel|friend|family|kind|social|community|value|culture|connect|service|wellbeing/i, 'connect'], [/home|life|cook|chore|money|practical|skill|health|food|independ/i, 'life']];

export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parseISO = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 864e5);
const weekIdx = date => (parseISO(date).getDay() + 6) % 7;
function hash(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; }

export function ageMonths(child, date) {
  const b = parseISO(child.birth), d = parseISO(date);
  let m = (d.getFullYear() - b.getFullYear()) * 12 + d.getMonth() - b.getMonth();
  if (d.getDate() < b.getDate()) m--;
  return m;
}
// Corrected age for children born preterm, used until 24 months (common paediatric practice).
export function devMonths(child, date) {
  const m = ageMonths(child, date), w = +child.pretermWeeks || 0;
  return w && m < 24 ? m - Math.round(w * 7 / 30.4) : m;
}
export function ageText(m) {
  if (m < 24) return `${m} months`;
  const y = Math.floor(m / 12), r = m % 12;
  return r ? `${y} years ${r} month${r > 1 ? 's' : ''}` : `${y} years`;
}
export function stageFor(D, m) {
  if (!D.stages.length || m < D.stages[0].age_min_months) return null;
  return D.stages.find(s => m >= s.age_min_months && m <= s.age_max_months) || D.stages[D.stages.length - 1];
}
export const coverageDays = stage => ['S1', 'S2', 'S3'].includes(stage.id) ? 14 : 30;

export function weekTemplate(D, stage) {
  const wp = D.weekly?.[stage.id]?.days || DEFAULT_WEEK;
  return wp.map(d => {
    const text = `${d.focus} ${d.examples || ''}`;
    return { name: d.day, theme: d.focus, examples: d.examples || '', outdoor: !!d.outdoor, family: !!d.family,
      rest: /no planned/i.test(d.examples || '') || /^rest\b/i.test(d.focus),
      revisit: /repeat|favourite|review|revis/i.test(d.focus),
      boost: [...new Set(KEYS.filter(([r]) => r.test(d.focus)).map(([, s]) => s))] };
  });
}
export const dayInfo = (D, stage, date) => weekTemplate(D, stage)[weekIdx(date)];

export function budgetFor(D, child, stage, date) {
  if (child.minutes) return child.minutes;               // the parent's available time is a hard cap
  const t = D.daily?.[stage.id]?.planned_total_minutes || '';
  const weekend = weekIdx(date) >= 5;
  const wk = t.match(/(\d+)\s*-\s*\d+\s*on\s*(weekends|free days)/i);
  if (weekend && wk) return +wk[1];
  const first = t.match(/(\d+)\s*-\s*\d+/);
  return first ? +first[1] : FALLBACK_BUDGET[stage.id];
}

export const childLogs = (S, child) => S.logs.filter(l => l.child === child.id);
const logCat = (D, l) => D.act[l.act]?.cat || l.cat;

// Learning-path level: the age stage plus any move the parent confirmed.
export function pathLevel(D, S, child, cat, stage) {
  const base = D.stages.indexOf(stage), adj = S.levels?.[child.id]?.[cat] || 0;
  return Math.max(0, Math.min(D.stages.length - 1, base + adj));
}
// Within-level difficulty nudge from the last few pieces of feedback.
export function levelOffset(S, child, cat, D) {
  const recent = childLogs(S, child).filter(l => logCat(D, l) === cat).slice(-3);
  const easy = recent.filter(l => l.fit === 'easy').length, hard = recent.filter(l => l.fit === 'hard').length;
  return easy >= 2 ? 1 : hard >= 2 ? -1 : 0;
}
// Part 10 progression rules for one learning path.
export function progression(D, S, child, cat, stage) {
  const logs = childLogs(S, child).filter(l => logCat(D, l) === cat);
  const last4 = logs.slice(-4), last3 = logs.slice(-3);
  const L = pathLevel(D, S, child, cat, stage), lvlStage = D.stages[L];
  const step = D.path[cat]?.steps.find(s => s.stage_id === lvlStage.id);
  const marks = S.marks?.[child.id] || {};
  const ticked = step ? step.objective_ids.filter(id => marks[id] === 'some' || marks[id] === 'often').length : 0;
  const lowEnjoy = logs.slice(-6).filter(l => l.enjoy === 1).length >= 3;
  if (last3.filter(l => l.fit === 'hard' || l.done === 'no').length >= 2 && L > 0) return { rule: 'back', L, lowEnjoy };
  if (last4.length >= 4 && last4.filter(l => l.fit !== 'hard').length >= 3 && step && ticked >= step.objective_ids.length / 2 && L < D.stages.length - 1) return { rule: 'up', L, lowEnjoy };
  return { rule: 'stay', L, lowEnjoy, n: logs.length };
}

// Talent discovery (Part 8): five signals rated 0-3, rolling weighted average, trend only after
// 4 observations across 3 different weeks. Shown as a word, never a number.
export function interestTrends(D, S, child) {
  const domains = D.talent?.domains || [];
  return domains.map(dm => {
    const obs = childLogs(S, child).filter(l => dm.categories.includes(logCat(D, l))).map(l => {
      const g = l.sig || { choose: l.again ? 2 : 0, enjoy: (l.enjoy || 2) - 1 + (l.enjoy === 3 ? 1 : 0), persist: l.kept ? 2 : 0, improve: 0, create: 0 };
      return { date: l.date, v: (g.choose + g.enjoy + g.persist + g.improve + g.create) / 15 };
    }).slice(-8);
    const weeks = new Set(obs.map(o => { const d = parseISO(o.date); return Math.floor((d - new Date(2020, 0, 6)) / 6048e5); })).size;
    let trend = null;
    if (obs.length >= 4 && weeks >= 3) {
      const h = Math.floor(obs.length / 2), avg = a => a.reduce((s, o) => s + o.v, 0) / a.length;
      const diff = avg(obs.slice(h)) - avg(obs.slice(0, h));
      trend = diff > 0.08 ? 'growing' : diff < -0.08 ? 'fading' : 'steady';
    }
    return { ...dm, n: obs.length, weeks, trend };
  });
}

function candidates(D, S, child, m, stage) {
  return D.activities.filter(a => !a.professional && !a.project && (a.supRank < 4 || child.fullAttention !== false)).map(a => {
    const sIdx = Math.min(...a.stageIds.map(id => D.stages.findIndex(s => s.id === id)).filter(i => i >= 0));
    const L = pathLevel(D, S, child, a.cat, stage);
    const tol = m < 72 ? [6, 12] : [12, 12];
    const ageOk = m >= a.minM - tol[0] && m <= a.maxM + tol[1];
    const gap = sIdx - L;
    if (Math.abs(gap) > 1 || (!ageOk && gap !== 0)) return null;
    return { a, gap, L };
  }).filter(Boolean);
}

export function scoreAll(D, S, child, date) {
  const m = devMonths(child, date), stage = stageFor(D, m);
  if (!stage) return [];
  const logs = childLogs(S, child), day = dayInfo(D, stage, date), target = coverageDays(stage);
  const lastByCat = {}, lowCat = {};
  for (const l of logs) { const c = logCat(D, l); if (!lastByCat[c] || l.date > lastByCat[c]) lastByCat[c] = l.date; }
  for (const c of Object.keys(lastByCat)) lowCat[c] = logs.filter(l => logCat(D, l) === c).slice(-6).filter(l => l.enjoy === 1).length >= 3;
  const growing = new Set(interestTrends(D, S, child).filter(t => t.trend === 'growing').flatMap(t => t.categories));
  const slotOf = cat => SLOTS.filter(s => s.cats.includes(cat)).map(s => s.id);
  return candidates(D, S, child, m, stage).map(({ a, gap }) => {
    const why = [];
    const since = lastByCat[a.cat] ? daysBetween(lastByCat[a.cat], date) : target;
    const need = Math.min(1, Math.max(0, since) / target);
    let interest = 0.5;
    if ((child.interests || []).includes(a.cat) || growing.has(a.cat)) { interest = 1; why.push('it matches an interest'); }
    if (lowCat[a.cat]) interest = 0.3;
    const off = levelOffset(S, child, a.cat, D);
    const wantDiff = Math.max(1, Math.min(3, 1 + (gap < 0 ? 0 : 1) + off));
    let lvl = gap === 0 ? 1 : gap < 0 ? 0.6 : 0.4;
    lvl *= 1 - 0.15 * Math.abs(a.diff - wantDiff);
    if (gap > 0) why.push('it is a step up in this area');
    const mine = logs.filter(l => l.act === a.id);
    const first = mine[0]?.date, last = mine.at(-1)?.date;
    const novelty = !mine.length ? 1 : daysBetween(last, date) <= 7 ? 0.2 : 0.6;
    if (!mine.length && !lastByCat[a.cat]) why.push('it is a new area to try');
    const sf = first ? daysBetween(first, date) : -1;
    const rep = mine.length && mine.length < 3 && last !== date && ((sf >= 3 && sf <= 5) || (sf >= 10 && sf <= 14)) ? 1 : 0;
    if (rep) why.push('a repeat now helps it stick');
    let s = 0.3 * need + 0.2 * interest + 0.2 * lvl + 0.1 * novelty + 0.1 * rep + 0.1;
    if (day.revisit && mine.some(l => l.enjoy === 3)) { s += 0.3; why.unshift('it is a favourite worth repeating'); }
    if (day.outdoor) s += a.setting === 'outdoor' ? 0.12 : a.setting === 'either' ? 0.06 : -0.05;
    if (slotOf(a.cat).some(x => day.boost.includes(x))) s += 0.06;
    if (child.noMaterials && a.materials.length > 2) s -= 0.08;
    if (child.group === 'solo' && a.grouping === 'group') return null;
    s += hash(date + child.id + a.id) * 0.06;
    return { a, s, why, gap, off };
  }).filter(Boolean).sort((x, y) => y.s - x.s);
}

function idea(D, child, stage, slot, date, used) {
  const cats = slot.cats.filter(c => D.path[c] && !used.has('cat:' + c));
  if (!cats.length) return null;
  const cat = cats.sort((x, y) => hash(date + x + child.id) - hash(date + y + child.id))[0];
  const step = D.path[cat].steps.find(s => s.stage_id === stage.id);
  if (!step) return null;
  const objs = step.objective_ids.map(id => D.obj[id]).filter(Boolean);
  const o = objs[Math.floor(hash(date + cat) * objs.length)] || objs[0];
  return { idea: true, cat, focus: step.focus, objective: o?.text || '', objId: o?.id, minutes: 5 };
}

// One day from the stage's daily template: a block each for body, mind, creativity, language, feelings and
// life skills, plus free play (not counted against the time). Never more than the parent's available minutes.
export function buildDay(D, S, child, date, { frozen } = {}) {
  const m = devMonths(child, date), stage = stageFor(D, m);
  if (!stage) return null;
  const day = dayInfo(D, stage, date), key = `${child.id}|${date}`;
  const busy = !!S.busy?.[key], rest = day.rest && !S.unrest?.[key];
  const budget = budgetFor(D, child, stage, date);
  const tpl = D.daily?.[stage.id];
  const base = { date, day, stage, ageM: ageMonths(child, date), devM: m, budget, busy, rest, tpl, key };
  if (busy || rest) return { ...base, used: 0, items: [] };
  const fixed = frozen ? (S.plans?.[key] || {}) : {};
  const skips = new Set(S.skips?.[key] || []);
  const ranked = scoreAll(D, S, child, date).filter(r => !skips.has(r.a.id));
  const used = new Set(), items = [];
  let left = budget;
  const rank = s => (day.boost.includes(s.id) ? 2 : 0) + (MUST.includes(s.id) ? 1 : 0);
  const order = [...SLOTS].sort((x, y) => rank(y) - rank(x));
  const per = ['S1', 'S2'].includes(stage.id) ? 8 : 12;
  const want = Math.max(MUST.length + 1, Math.min(SLOTS.length, Math.round(budget / per)));
  for (const slot of order) {
    if (items.length >= want) break;
    const must = MUST.includes(slot.id), boosted = day.boost.includes(slot.id);
    const reserve = 5 * MUST.filter(id => id !== slot.id && !items.some(it => it.slot.id === id)).length;
    const room = boosted && !items.some(it => day.boost.includes(it.slot.id)) ? Math.round((left - reserve) * 0.7) : Math.min(left - reserve, Math.max(per, Math.round((left - reserve) / Math.max(1, want - items.length) * 1.5)));
    let r = null;
    const fx = fixed[slot.id] && D.act[fixed[slot.id]];
    if (fx) r = { a: fx, why: [], gap: 0, off: levelOffset(S, child, fx.cat, D) };
    else if (room >= 5) r = ranked.find(r => slot.cats.includes(r.a.cat) && !used.has(r.a.id) && !used.has('cat:' + r.a.cat) && r.a.dMin <= room);
    if (r) {
      const minutes = Math.max(r.a.dMin, Math.min(Math.round((r.a.dMin + r.a.dMax) / 2), room));
      used.add(r.a.id); used.add('cat:' + r.a.cat); left -= minutes;
      items.push({ slot, ...r, minutes });
    } else if ((must || boosted) && left >= 5) {
      const i = idea(D, child, stage, slot, date, used);
      if (i) { used.add('cat:' + i.cat); left -= i.minutes; items.push({ slot, ...i }); }
    }
  }
  items.sort((x, y) => SLOTS.indexOf(x.slot) - SLOTS.indexOf(y.slot));
  return { ...base, used: budget - Math.max(0, left), items };
}

// Top choices for one block, for "let them choose" (from about age 6).
export function choicesFor(D, S, child, date, slotId, n = 3) {
  const slot = SLOTS.find(s => s.id === slotId);
  const key = `${child.id}|${date}`, skips = new Set(S.skips?.[key] || []);
  return scoreAll(D, S, child, date).filter(r => slot.cats.includes(r.a.cat) && !skips.has(r.a.id)).slice(0, n);
}

export function freeze(S, child, plan) {
  if (!plan.items.length) return;
  S.plans ||= {};
  const p = S.plans[plan.key] ||= {};
  for (const i of plan.items) if (i.a && p[i.slot.id] === undefined) p[i.slot.id] = i.a.id;
}
export function setPick(S, child, date, slotId, actId) {
  const key = `${child.id}|${date}`; S.plans ||= {}; (S.plans[key] ||= {})[slotId] = actId;
}
export function swap(S, child, date, slotId, actId) {
  const key = `${child.id}|${date}`;
  S.skips ||= {}; (S.skips[key] ||= []).push(actId);
  if (S.plans?.[key]) delete S.plans[key][slotId];
}
export function weekDates(date) {
  const d = parseISO(date), mon = new Date(d); mon.setDate(d.getDate() - weekIdx(date));
  return [...Array(7)].map((_, i) => { const x = new Date(mon); x.setDate(mon.getDate() + i); return iso(x); });
}
export function categoryStats(D, S, child) {
  const st = {};
  for (const l of childLogs(S, child)) {
    const cat = logCat(D, l); if (!cat) continue;
    const c = st[cat] ||= { n: 0, enjoy: 0, last: null };
    c.n++; c.enjoy += l.enjoy || 2; if (!c.last || l.date > c.last) c.last = l.date;
  }
  for (const c of Object.values(st)) c.avg = c.enjoy / c.n;
  return st;
}
