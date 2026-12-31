// Loads the curriculum JSON (offline: served from the app's own data/ folder and cached by sw.js)
// and turns every activity into one consistent shape, whatever the source file's field names.

const FILES = ['stages', 'categories', 'objectives', 'learning_paths', 'references', 'activities', 'books', 'reading_goals',
  'daily_plans', 'weekly_plans', 'planning_rules', 'personalization_rules', 'talent_discovery', 'sel_modules', 'curiosity_paths',
  'safety_guidelines', 'safety_standards', 'book_guide', 'food_plans'];

async function getJSON(name) {
  try {
    const r = await fetch(`data/${name}.json`, { cache: 'no-cache' });
    if (!r.ok) return null;
    return await r.json();
  } catch { return null; }
}

const pick = (o, ...keys) => { for (const k of keys) if (o && o[k] != null && o[k] !== '') return o[k]; };
const arr = v => v == null ? [] : Array.isArray(v) ? v : typeof v === 'string' ? v.split(/\n|;\s*/).map(s => s.trim()).filter(Boolean) : [v];
const num = v => (v == null || v === '' || isNaN(+v)) ? null : +v;

const SUP = {
  constant: { rank: 4, label: "Constant: an adult within arm's reach" },
  close: { rank: 3, label: 'Close: an adult present and engaged' },
  active: { rank: 3, label: 'Close: an adult present and engaged' },
  nearby: { rank: 2, label: 'Nearby: an adult close by to help' },
  independent: { rank: 1, label: 'Independent, with a check-in' },
  none: { rank: 0, label: 'No special supervision' },
  professional: { rank: 5, label: 'Professional guidance needed' },
};

export function normActivity(a, stages) {
  const ar = a.age_range || {};
  let minM = num(pick(ar, 'min_months')), maxM = num(pick(ar, 'max_months'));
  if (minM == null && a.age_min != null) minM = num(a.age_min) * 12;
  if (maxM == null && a.age_max != null) maxM = num(a.age_max) * 12 + 11;
  const stageIds = arr(pick(a, 'stage_ids', 'stage_id', 'stages'));
  if (minM == null && stageIds.length) {
    const ss = stages.filter(s => stageIds.includes(s.id));
    if (ss.length) { minM = Math.min(...ss.map(s => s.age_min_months)); maxM = Math.max(...ss.map(s => s.age_max_months)); }
  }
  const dur = pick(a, 'duration_minutes', 'duration_min', 'duration');
  let dMin = 10, dMax = 15, dNote = '', hours = false;
  if (dur && typeof dur === 'object') { dMin = num(dur.min) ?? 10; dMax = num(dur.max) ?? dMin; dNote = String(dur.note || '').trim(); }
  else if (num(dur) != null) { dMin = dMax = num(dur); }
  if (/\bhours?\b/i.test(dNote)) hours = true;
  if (dMax < dMin) dMax = dMin;
  const range = dMin === dMax ? `${dMin}` : `${dMin}–${dMax}`;
  let durText;
  if (hours) durText = /^\d/.test(dNote) ? dNote.replace(/(\d)\s*-\s*(\d)/, '$1–$2') : `${range} hours ${dNote}`;
  else if (/^\d[\d\s-]*(weeks?|days?|months?)\b/i.test(dNote)) durText = dNote.replace(/(\d)\s*-\s*(\d)/, '$1–$2');
  else if (/^\d/.test(dNote)) durText = dNote.replace(/^(\d+(?:\s*-\s*\d+)?)/, m => m.replace(/\s*-\s*/, '–') + ' min');
  else durText = `${range} min${dNote ? ' · ' + dNote : ''}`;
  const project = hours || /several|ongoing/i.test(dNote) || /^\d[\d\s-]*(weeks?|days?|months?)\b/i.test(dNote);
  const diff = pick(a, 'difficulty');
  const dl = typeof diff === 'object' ? num(diff.level) : num(diff) ?? ({ easy: 1, moderate: 2, medium: 2, challenging: 3, hard: 3 }[String(diff).toLowerCase()]);
  const sup = pick(a, 'supervision');
  const supLevel = String(typeof sup === 'object' ? sup.level : sup || 'close').toLowerCase();
  const supInfo = SUP[supLevel] || SUP.close;
  const v = a.variations || {};
  const setting = String(pick(a, 'setting', 'indoor_outdoor') || 'either').toLowerCase().replace('both', 'either');
  const grouping = String(pick(a, 'group_type', 'grouping', 'group') || 'either').toLowerCase().replace('both', 'either');
  return {
    id: a.id, name: pick(a, 'name', 'title') || a.id,
    minM: minM ?? 12, maxM: maxM ?? 227,
    ageLabel: ar.label || null,
    stageIds: stageIds.length ? stageIds : stages.filter(s => s.age_max_months >= (minM ?? 0) && s.age_min_months <= (maxM ?? 999)).map(s => s.id),
    cat: pick(a, 'category_id', 'category'), sub: pick(a, 'subcategory_id', 'subcategory'),
    objective: pick(a, 'learning_objective', 'objective') || '',
    why: pick(a, 'why_it_matters', 'why') || '',
    steps: arr(pick(a, 'instructions', 'steps')),
    materials: arr(pick(a, 'materials', 'materials_required')).filter(m => !/^none$/i.test(m)),
    dMin: hours ? dMin * 60 : dMin, dMax: hours ? dMax * 60 : dMax, durText, project, diff: dl || 1, diffLabel: (typeof diff === 'object' && diff.label) || ['', 'Easy', 'Moderate', 'Challenging'][dl || 1],
    benefits: arr(pick(a, 'expected_benefits', 'benefits')).join ? arr(pick(a, 'expected_benefits', 'benefits')) : [],
    safety: pick(a, 'safety', 'safety_considerations') || '',
    sup: supLevel, supRank: supInfo.rank, supLabel: (typeof sup === 'object' && sup.description) || supInfo.label,
    professional: !!a.requires_professional_guidance || supLevel === 'professional',
    setting: ['indoor', 'outdoor'].includes(setting) ? setting : 'either',
    grouping: ['individual', 'group'].includes(grouping) ? grouping : 'either',
    easier: pick(v, 'easier') || pick(a, 'easier') || '', harder: pick(v, 'harder') || pick(a, 'harder') || '',
    progression: pick(a, 'progression', 'next_step', 'next_level') || '',
    nextIds: arr(a.next_activity_ids),
    evidence: pick(a, 'evidence_level', 'evidence') || 'S',
    refIds: arr(a.reference_ids), objIds: arr(a.objective_ids),
    sample: !!a.sample,
  };
}

const byStage = a => Object.fromEntries((a || []).map(x => [x.stage_id, x]));

export async function loadData() {
  const raw = {};
  await Promise.all(FILES.map(async f => { raw[f] = await getJSON(f); }));
  const stages = raw.stages || [];
  const D = {
    stages, raw,
    categories: raw.categories || [],
    objectives: raw.objectives || [],
    paths: raw.learning_paths || [],
    references: raw.references || [],
    books: raw.books || [], bookGuide: raw.book_guide || {}, food: raw.food_plans || null,
    readingGoals: byStage(raw.reading_goals),
    daily: byStage(raw.daily_plans), weekly: byStage(raw.weekly_plans),
    planning: raw.planning_rules || null, rules: raw.personalization_rules || null,
    talent: raw.talent_discovery || null, sel: raw.sel_modules || null, curiosity: raw.curiosity_paths || [],
    safety: raw.safety_guidelines || [], standards: raw.safety_standards || null,
  };
  let acts = (raw.activities || []).map(a => normActivity(a, stages));
  // Placeholder activities fill only the stages the curriculum has not covered yet.
  const covered = new Set(acts.flatMap(a => a.stageIds));
  const samples = ((await getJSON('sample_activities')) || []).map(a => normActivity(a, stages))
    .filter(a => !a.stageIds.some(s => covered.has(s)));
  D.sampleCount = samples.length;
  D.activities = acts.concat(samples);
  D.cat = Object.fromEntries(D.categories.map(c => [c.id, c]));
  D.stage = Object.fromEntries(stages.map(s => [s.id, s]));
  D.obj = Object.fromEntries(D.objectives.map(o => [o.id, o]));
  D.path = Object.fromEntries(D.paths.map(p => [p.category_id, p]));
  D.ref = Object.fromEntries(D.references.map(r => [r.id, r]));
  D.act = Object.fromEntries(D.activities.map(a => [a.id, a]));
  D.ok = stages.length > 0;
  return D;
}

export const EVIDENCE = { E: 'Scientific evidence', P: 'Established practice', S: 'General suggestion' };
