const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const cache = {};
/** Loads a TypeScript module and its relative imports; package imports resolve normally. */
function load(file) {
  if (cache[file]) return cache[file];
  const exports = (cache[file] = {});
  const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '..', file + '.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('require', 'exports', code)(name => name.startsWith('.') ? load(path.posix.join(path.posix.dirname(file), name)) : require(name), exports);
  return exports;
}
const W = load('lib/wrapped');
const { computeChallenge } = load('lib/ehChallenge');
const { addDataDays, mondayOf } = load('lib/milestones');
const { companions, summarizePax, defaultDataFilters } = load('lib/dataExplorer');
const art = load('app/wrapped/art');

const row = (pax, date, extra = {}) => ({ pax, date, site: 'Divento', city: '', post: true, q: false, fng: false, qs: false, qsq: false, ...extra });
const person = (name, ehBy = null, region = 'Bedrock') => ({ name, region, ehBy });
const site = (name, active = true) => ({ name, city: 'Roseville', active });
const SITES = [site('Divento'), site('Hilltop'), site('Spartan'), site('Trailhead'), site('CSAUP', false)];
const ASOF = '2026-12-21';
/** `roster` may carry hidden names; like the live loader, only public ones reach ExplorerData. */
function build(name, rows, roster = [], extra = {}) {
  const hidden = n => /\(archived\)|\(<\s*18\)/i.test(n);
  const all = [...rows, row('Anchor', ASOF)];
  const people = [person('Anchor'), ...roster];
  const data = { rows: all.filter(r => !hidden(r.pax)), people: people.filter(p => !hidden(p.name)).map(p => ({ ...p, ehBy: p.ehBy && hidden(p.ehBy) ? null : p.ehBy })), sites: SITES, asOf: ASOF, loadedAt: '', ...extra };
  const bedrock = new Set(people.filter(p => p.region === 'Bedrock').map(p => p.name.toLowerCase()));
  const attendance = all.filter(r => r.date <= '2026-12-31').map(r => ({ pax: r.pax, site: r.site, date: r.date, post: r.post, fng: r.fng && bedrock.has(r.pax.toLowerCase()) }));
  const challenge = computeChallenge(attendance, people.filter(p => p.ehBy).map(p => ({ pax: p.name, ehBy: p.ehBy })), 'year');
  return extra.deep ? extra.deep(data, challenge) : W.buildWrapped(data, challenge, name);
}
const Quiz = load('lib/wrappedQuiz');
const { buildDeep } = load('lib/wrappedDeep');
const dig = (name, rows, roster) => build(name, rows, roster, { deep: (data, challenge) => {
  const stats = W.buildWrapped(data, challenge, name);
  return { stats, deep: buildDeep(data, challenge, stats) };
} });
const daily = (pax, from, count, step = 1, extra = {}) => Array.from({ length: count }, (_, i) => row(pax, addDataDays(from, i * step), extra));

test('One post: a full, friendly story with no invented favourites, streaks or zeros', () => {
  const s = build('Solo', [row('Solo', '2026-03-04'), row('Mate', '2026-03-04')], [person('Solo'), person('Mate')]);
  assert.equal(s.posts, 1);
  assert.deepEqual(s.home, ['Divento']);
  assert.deepEqual([s.favoriteDays, s.bestMonths, s.streak, s.q, s.eh, s.buddies, s.fng], [[], [], null, null, null, null, null]);
  assert.deepEqual(s.milestones, []);
  assert.equal(s.nextMilestone, null);
  assert.equal(s.crew, 1);
  assert.deepEqual(W.wrappedCards(s), ['open', 'posts', 'aos', 'crew', 'type', 'summary']);
  assert.equal(s.type.key, 'foundation'); // a three-man region puts him at the top
});

test('One post in a real-sized region: no rank, and a welcoming type', () => {
  const others = Array.from({ length: 60 }, (_, i) => daily('Man ' + i, '2026-02-01', 5)).flat();
  const s = build('Solo', [...others, row('Solo', '2026-03-10')], [person('Solo')]);
  assert.equal(s.rank, null);
  assert.equal(s.topPercent, null);
  assert.equal(s.type.name, 'The First Layer');
  assert.equal(s.type.evidence, '1 post at Divento.');
  assert.equal(s.crew, 0);
  assert.ok(!W.wrappedCards(s).includes('crew'));
});

test('No Q leaves the Q card out; a first Q counts as new only when no earlier year has one', () => {
  const none = build('Alex', daily('Alex', '2026-05-01', 6), [person('Alex')]);
  assert.equal(none.q, null);
  assert.ok(!W.wrappedCards(none).includes('q'));
  const first = build('Alex', [row('Alex', '2025-08-01'), row('Alex', '2026-05-01', { q: true, site: 'Hilltop' }), row('Bo', '2026-05-01', { site: 'Hilltop' }), row('Cy', '2026-05-01')], [person('Alex')]);
  assert.deepEqual(first.q, { count: 1, menLed: 1, topSite: 'Hilltop', first: { date: '2026-05-01', site: 'Hilltop' }, reached: null });
  const again = build('Alex', [row('Alex', '2025-08-01', { q: true }), row('Alex', '2026-05-01', { q: true })], [person('Alex')]);
  assert.equal(again.q.first, null);
  assert.equal(again.q.count, 1);
});

test('Names match by case, spacing and punctuation, but never guess between two men', () => {
  const rows = [row('B.A.R.T.', '2026-01-05'), row(' b.a.r.t. ', '2026-01-06'), row('Baywatch', '2026-01-05'), row('Baywatch (RN)', '2026-01-05'), row('Ctrl+V', '2026-01-05')];
  const roster = [person('B.A.R.T.'), person('Baywatch'), person('Baywatch (RN)'), person('Ctrl+V')];
  for (const q of ['B.A.R.T.', 'bart', ' BART ']) assert.equal(build(q, rows, roster).name, 'B.A.R.T.');
  assert.equal(build('bart', rows, roster).posts, 2);
  assert.equal(build('baywatch', rows, roster).name, 'Baywatch');
  assert.equal(build('Baywatch  (rn)', rows, roster).name, 'Baywatch (RN)');
  assert.equal(build('ctrl v', rows, roster).name, 'Ctrl+V');
  assert.equal(build('bay', rows, roster), null);
  assert.equal(build('', rows, roster), null);
  assert.equal(W.findWrappedName([{ name: 'A.B', posts: 1 }, { name: 'AB.', posts: 1 }], 'ab'), null);
  assert.equal(W.wrappedURL('Ctrl+V'), '/wrapped/Ctrl%2BV');
  assert.equal(W.wrappedURL('Hot #9'), '/wrapped/Hot%20%239');
});

test('Tied AOs are all home; a CSAUP is home only when it is all he has', () => {
  const tied = build('Alex', [row('Alex', '2026-02-02', { site: 'Spartan' }), row('Alex', '2026-02-03', { site: 'Hilltop' }), row('Alex', '2026-02-04', { site: 'CSAUP' })], [person('Alex')]);
  assert.deepEqual(tied.home, ['Hilltop', 'Spartan']);
  assert.deepEqual(tied.aos, { visited: 2, active: 4 });
  const event = build('Alex', [row('Alex', '2026-02-02', { site: 'CSAUP' })], [person('Alex')]);
  assert.deepEqual(event.home, ['CSAUP']);
  assert.equal(event.aos.visited, 0);
});

test('Weekly streak counts Monday weeks, breaks on an empty one, and knows if it is alive', () => {
  // Sunday then Monday are different weeks; three weeks, a gap, then two.
  const s = build('Alex', ['2026-03-01', '2026-03-02', '2026-03-10', '2026-03-24', '2026-04-05'].map(d => row('Alex', d)), [person('Alex')]);
  assert.deepEqual(s.streak, { weeks: 3, from: '2026-02-23', to: '2026-03-09', current: false });
  const live = build('Alex', ['2026-12-05', '2026-12-13', '2026-12-19'].map(d => row('Alex', d)), [person('Alex')]);
  assert.deepEqual([live.streak.weeks, live.streak.current], [3, true]);
  // Last year's posts never lengthen a 2026 streak.
  const edge = build('Alex', ['2025-12-24', '2025-12-30', '2026-01-02', '2026-01-06'].map(d => row('Alex', d)), [person('Alex')]);
  assert.deepEqual([edge.streak.weeks, edge.streak.from], [2, '2025-12-29']);
  assert.equal(edge.weeks[0].posts, 1);
});

test('Posts, Qs and companions equal the profile helpers for 2026; Qsource is not a post', () => {
  const rows = [...daily('Alex', '2026-01-01', 30), row('Alex', '2026-02-10', { post: false, qs: true }), ...daily('Bo', '2026-01-10', 12), row('Alex', '2025-12-31'), row('Bo', '2025-12-31')];
  const s = build('Alex', rows, [person('Alex'), person('Bo')]);
  const data = { rows: rows.filter(r => r.date >= '2026'), people: [], sites: SITES, asOf: ASOF };
  assert.equal(s.posts, summarizePax(data, defaultDataFilters(ASOF)).find(p => p.name === 'Alex').posts);
  assert.equal(s.posts, 30);
  assert.deepEqual(s.buddies, { names: ['Bo'], posts: companions(data, 'Alex', 'with')[0].count });
  assert.equal(s.recordedPosts, 31);
  assert.equal(s.months.reduce((a, b) => a + b), 30);
  assert.equal(s.weekdays.reduce((a, b) => a + b), 30);
  assert.equal(s.layers.length, 30);
});

test('Milestones use all recorded posts but show only those reached in 2026', () => {
  const s = build('Alex', [...daily('Alex', '2025-06-01', 150), ...daily('Alex', '2026-01-01', 60)], [person('Alex')]);
  assert.deepEqual(s.milestones, [{ target: 200, date: '2026-02-19' }]);
  assert.equal(s.nextMilestone, 250);
  const quarter = build('Alex', [...daily('Alex', '2025-06-01', 150), ...daily('Alex', '2026-01-01', 100)], [person('Alex')]);
  assert.deepEqual(quarter.milestones.map(m => m.target), [200, 250]);
  assert.equal(quarter.nextMilestone, 300);
  const before = build('Alex', [...daily('Alex', '2025-06-01', 110), ...daily('Alex', '2026-01-01', 5)], [person('Alex')]);
  assert.deepEqual(before.milestones, []);
});

test('Rank shares places on a tie, then gives way to a top-half percentile', () => {
  const rows = Array.from({ length: 100 }, (_, i) => daily('Man ' + i, '2026-01-01', 101 - i)).flat();
  rows.push(row('Man 1', '2026-08-01'));
  assert.deepEqual(build('Man 0', rows).rank, { place: 1, tied: true });
  assert.deepEqual(build('Man 1', rows).rank, { place: 1, tied: true });
  assert.deepEqual(build('Man 2', rows).rank, { place: 3, tied: false });
  const mid = build('Man 40', rows);
  assert.deepEqual([mid.rank, mid.topPercent], [null, 41]);
  assert.equal(build('Man 80', rows).topPercent, null);
});

test('FNG card needs an FNG row on a Bedrock Roster name in 2026', () => {
  const rows = [row('Newt', '2026-04-08', { fng: true, site: 'Spartan' }), row('Visitor', '2026-04-08', { fng: true }), row('Vet', '2025-07-01', { fng: true }), row('Vet', '2026-01-10')];
  const roster = [person('Newt', 'Vet'), person('Visitor', null, 'Junction'), person('Vet')];
  assert.deepEqual(build('Newt', rows, roster).fng, { date: '2026-04-08', site: 'Spartan', ehBy: 'Vet', classSize: 1 });
  assert.equal(build('Newt', rows, roster).type.key, 'foundation');
  assert.equal(build('Visitor', rows, roster).fng, null);
  assert.equal(build('Vet', rows, roster).fng, null);
  assert.deepEqual(build('Vet', rows, roster).eh, { count: 1, men: [{ name: 'Newt', posts: 1 }] });
});

test('Under-18 and archived men get no Wrapped and are never named on anyone’s card', () => {
  const rows = [row('Alex', '2026-04-08', { q: true }), row('Alex', '2026-04-15'), row('Sprout (<18)', '2026-04-08', { fng: true }), row('Sprout (<18)', '2026-04-15'), row('Gone (Archived)', '2026-04-08', { fng: true }), row('Gone (Archived)', '2026-04-15'), row('Kid', '2026-04-08', { fng: true })];
  const roster = [person('Alex'), person('Sprout (<18)', 'Alex'), person('Gone (Archived)', 'Alex'), person('Kid', 'Sprout (<18)')];
  for (const q of ['Sprout (<18)', 'Sprout', 'Gone (Archived)', 'gone', 'Hidden PAX']) assert.equal(build(q, rows, roster), null, q);
  const s = build('Alex', rows, roster);
  assert.equal(s.eh, null); // hidden men are neither named nor counted
  assert.doesNotMatch(JSON.stringify([s, build('Kid', rows, roster)]), /Sprout|Gone|Hidden/);
  assert.equal(build('Kid', rows, roster).fng.ehBy, null);
  const data = { rows, people: roster, sites: SITES, asOf: ASOF };
  assert.deepEqual(W.wrappedNames(data).map(n => n.name), ['Alex', 'Kid']);
});

test('The story stays on 2026 after the calendar turns', () => {
  const s = build('Alex', [...daily('Alex', '2026-12-28', 10), row('Alex', '2027-02-01', { q: true })], [person('Alex')], { asOf: '2027-02-01' });
  assert.equal(s.posts, 4);
  assert.equal(s.asOf, '2026-12-31');
  assert.equal(s.q, null);
  assert.equal(build('Late', [row('Late', '2027-01-02')], [person('Late')]), null);
});

test('Type evidence quotes the numbers it is based on', () => {
  const crowd = Array.from({ length: 6 }, (_, i) => daily('Top ' + i, '2026-01-01', 90)).flat();
  const type = (rows, p = person('Alex')) => build('Alex', [...crowd, ...rows], [p]).type;
  assert.deepEqual(type(daily('Alex', '2026-01-01', 12, 1, { site: 'Trailhead' })), { key: 'roadrunner', name: 'The Road Runner', evidence: '100% of posts at run sites.' });
  assert.equal(type(daily('Alex', '2026-01-01', 12)).evidence, 'Planted at Divento: 100% of posts.');
  assert.equal(type([row('Alex', '2025-09-09'), row('Alex', '2026-02-02')]).evidence, 'With Bedrock since September 2025.');
  assert.equal(type([row('Alex', '2026-02-02'), ...daily('Alex', '2026-06-01', 6, 2)]).evidence, 'Back Jun 1 after 119 days.');
  assert.equal(type([row('Alex', '2026-02-02')], person('Alex', null, 'Rubicon')).evidence, 'From Rubicon, 1 post with Bedrock.');
});

test('Pressed lines always fit their box, and every post is in the core', () => {
  for (const name of ['O2', 'Rock Hound', 'Long Way Home (AG)', 'THE GREAT AWAKENING', 'Señor', '248']) {
    const { lines, fits } = art.pressLines(name.toUpperCase(), 342, 150, 300);
    assert.equal(lines.join(' '), name.toUpperCase());
    for (const f of fits) assert.ok(f.width <= 342.01 && f.size > 20 && f.size <= 150, name);
  }
  assert.equal(art.coreLayers(['Divento', 'Spartan', 'Divento'], 330, 1200, 'x').layers.length, 3);
  assert.equal(art.coreLayers(['Divento'], 330, 1200, 'x').top, 1126);
  assert.deepEqual(art.coreLayers(['Divento'], 330, 1200, 'x'), art.coreLayers(['Divento'], 330, 1200, 'x'));
  assert.equal(mondayOf('2026-01-01'), '2025-12-29');
});

test('Q milestones are 10 then every 25, counted from all recorded Qs', () => {
  const s = build('Alex', [...daily('Alex', '2025-12-28', 12, 1, { q: true })], [person('Alex')]);
  assert.deepEqual(s.q.reached, { target: 10, date: '2026-01-06' });
  const old = build('Alex', [...daily('Alex', '2025-06-01', 10, 1, { q: true }), row('Alex', '2026-02-01', { q: true })], [person('Alex')]);
  assert.equal(old.q.reached, null);
});

test('The guess offers the twin and the next two, only when one man is clearly first', () => {
  const s = build('Alex', [...daily('Alex', '2026-01-01', 4), ...daily('Zed', '2026-01-01', 4), ...daily('Bo', '2026-01-01', 2), row('Cy', '2026-01-01'), row('Kid (<18)', '2026-01-01')], [person('Alex'), person('Kid (<18)')]);
  assert.deepEqual(s.buddies, { names: ['Zed'], posts: 4 });
  assert.deepEqual(s.lineup, ['Bo', 'Cy', 'Zed']);
  assert.deepEqual(s.opened, { date: '2026-01-01', site: 'Divento' });
  const tie = build('Alex', [...daily('Alex', '2026-01-01', 4), ...daily('Zed', '2026-01-01', 4), ...daily('Bo', '2026-01-01', 4), row('Cy', '2026-01-01')], [person('Alex')]);
  assert.equal(tie.lineup, null);
});

test('AO list and visited count agree; events are listed apart', () => {
  const s = build('Alex', [...daily('Alex', '2026-02-01', 3), row('Alex', '2026-03-01', { site: 'Hilltop' }), ...daily('Alex', '2026-04-01', 2, 1, { site: 'CSAUP' })], [person('Alex')]);
  assert.equal(s.aos.visited, 2);
  assert.deepEqual(s.events, [{ site: 'CSAUP', posts: 2 }]);
  assert.equal(s.sites.length, s.aos.visited + s.events.length);
});

test('A Q on his own FNG row is dropped only when another man is credited that day', () => {
  const fng = row('Newt', '2026-10-29', { fng: true, q: true });
  const roster = [person('Newt'), person('Vet')];
  const quirk = build('Newt', [fng, row('Vet', '2026-10-29', { q: true }), ...daily('Newt', '2026-11-03', 3, 7)], roster);
  assert.equal(quirk.q, null);
  assert.ok(!W.wrappedCards(quirk).includes('q'));
  assert.equal(build('Newt', [fng, row('Vet', '2026-10-29')], roster).q.count, 1); // the only Q recorded
  const later = build('Newt', [fng, row('Vet', '2026-10-29', { q: true }), row('Newt', '2026-11-10', { q: true, site: 'Hilltop' })], roster);
  assert.deepEqual([later.q.count, later.q.first], [1, { date: '2026-11-10', site: 'Hilltop' }]);
});

const R = load('lib/wrappedRegion');
const region = (rows, people = [], asOf = ASOF) => R.buildRegion({ rows, people, sites: SITES, asOf, loadedAt: '' });

test('Region totals count posts, workouts, men and months from 2026 only', () => {
  const s = region([row('Alex', '2025-12-31'), row('Alex', '2026-01-02'), row('Bo', '2026-01-02'), row('Alex', '2026-01-02', { site: 'CSAUP' }), row('Alex', '2026-03-02', { site: 'Trailhead' }), row('Bo', '2026-03-03', { post: false, qs: true }), row('Kid (<18)', '2026-01-02'), row('Gone (Archived)', '2026-01-03')]);
  assert.deepEqual([s.posts, s.workouts, s.men], [4, 3, 2]);
  assert.deepEqual(s.months.slice(0, 3), [3, 0, 1]);
  assert.equal(s.months.reduce((a, b) => a + b), s.posts);
  assert.doesNotMatch(JSON.stringify(s), /Kid|Gone|Alex|Bo\b/); // no names at all
});

test('First-timers need a 2026 FNG row on a Bedrock Roster name; each group holds the next', () => {
  const s = region(
    [row('One', '2026-02-01', { fng: true }), row('Two', '2026-02-01', { fng: true }), row('Two', '2026-02-08'), ...daily('Ten', '2026-02-01', 10).map((r, i) => ({ ...r, fng: !i })), row('Visitor', '2026-02-01', { fng: true }), row('Old', '2025-07-01', { fng: true }), row('Old', '2026-02-01')],
    [person('One'), person('Two'), person('Ten'), person('Visitor', null, 'Junction'), person('Old')],
  );
  assert.deepEqual(s.fngs, { count: 3, back: 2, five: 1, ten: 1 });
  assert.equal(s.aos.find(a => a.site === 'Divento').firstPosts, 3);
});

test('Leaders, connected AOs and AO facts', () => {
  const s = region([row('Alex', '2025-08-01', { q: true }), row('Alex', '2026-02-01', { q: true }), row('Bo', '2026-02-01', { q: true, site: 'Hilltop' }), row('Alex', '2026-02-02', { site: 'Hilltop' }), row('Cy', '2026-02-02', { site: 'Hilltop' }), row('Cy', '2026-02-03', { site: 'CSAUP' })]);
  assert.deepEqual(s.leaders, { count: 2, first: 1 });
  assert.deepEqual(s.connected, { twoPlus: 1, all: 1, pairs: [{ a: 'Hilltop', b: 'Divento', men: 1 }] });
  assert.deepEqual(s.aos.map(a => [a.site, a.posts, a.isNew, R.aoFact(a)]), [['Hilltop', 3, true, '1 different Q'], ['Divento', 1, false, '1 different man']]);
  assert.ok(R.regionCards(s).includes('connected'));
  assert.ok(!R.regionCards(s).includes('fngs'));
  assert.ok(R.regionCards(s).includes('yours'));
  assert.ok(!R.regionCards(s, true).includes('yours')); // a man already in his own story
});

test('Region story needs 2026 data and stops at Dec 31', () => {
  assert.equal(region([row('Alex', '2025-12-01')], [], '2025-12-02'), null);
  const s = region([row('Alex', '2026-12-30'), row('Alex', '2027-01-02')], [], '2027-01-03');
  assert.deepEqual([s.posts, s.asOf], [1, '2026-12-30']); // the last 2026 row
});

test('The post guess offers three different answers, one of them right', () => {
  const places = new Set();
  for (const posts of [5541, 120, 1]) for (const seed of ['Alex', 'Bo', 'Cy', 'Dee', 'Eli', 'Fox', 'bedrock']) {
    const g = Quiz.totalQuiz({ posts }, seed);
    assert.equal(new Set(g.options).size, 3);
    assert.ok(g.options.includes(g.right[0]));
    assert.deepEqual(g, Quiz.totalQuiz({ posts }, seed)); // same on the server and the phone
    places.add(g.options.indexOf(g.right[0]));
  }
  assert.equal(places.size, 3); // never always the biggest
});

test('Every question offers three different answers with the right one among them', () => {
  const places = new Set();
  for (let posts = 12; posts < 320; posts++) {
    const g = Quiz.postsQuiz({ posts, name: 'Man ' + posts });
    assert.equal(new Set(g.options).size, 3, String(posts));
    assert.deepEqual(g.right, [String(posts)]);
    places.add(g.options.indexOf(g.right[0]));
  }
  assert.equal(places.size, 3);
  assert.equal(Quiz.postsQuiz({ posts: 11, name: 'Alex' }), null);
  const men = (...n) => ({ regulars: n.map((posts, i) => ({ name: ['Zed', 'Bo', 'Cy'][i], posts })) });
  assert.deepEqual(Quiz.regularQuiz(men(9, 8, 7)), { options: ['Bo', 'Cy', 'Zed'], right: ['Zed'] });
  assert.deepEqual(Quiz.regularQuiz(men(9, 9, 7)).right, ['Zed', 'Bo']); // tied, so either
  assert.equal(Quiz.regularQuiz(men(9, 9, 9)), null);
  assert.equal(Quiz.regularQuiz(men(9, 8)), null);
  const pairs = (...n) => ({ connected: { pairs: n.map((men, i) => ({ a: 'S' + i, b: 'T' + i, men })) } });
  assert.deepEqual(Quiz.pairQuiz(pairs(9, 8, 7, 6)), { options: ['S0 & T0', 'S1 & T1', 'S2 & T2'], right: ['S0 & T0'] });
  assert.equal(Quiz.pairQuiz(pairs(9, 9, 7)), null);
});

test('Dig deeper lists add up to the cards, and name no hidden man', () => {
  const rows = [
    ...daily('Alex', '2026-01-01', 8), row('Alex', '2025-08-01'), row('Bo', '2025-08-01'), ...daily('Bo', '2026-01-01', 3),
    row('Alex', '2026-05-01', { q: true, site: 'Hilltop' }), row('New One', '2026-05-01', { site: 'Hilltop', fng: true }), row('Kid (<18)', '2026-05-01', { site: 'Hilltop' }),
    row('Alex', '2026-06-01', { q: true }), row('New Two', '2026-06-01', { fng: true }), row('Alex', '2026-07-01', { site: 'CSAUP' }), row('Alex', '2026-07-02', { post: false, qs: true }),
  ];
  const { stats, deep } = dig('Alex', rows, [person('Alex'), person('Bo'), person('New One', 'Alex'), person('New Two', 'New One'), person('Kid (<18)', 'New One')]);
  assert.equal(deep.log.length, stats.posts);
  assert.equal(deep.log[0].date, '2026-07-01');
  assert.equal(deep.log[0].men, undefined); // too many posts to name everyone
  assert.equal(deep.qs.length, stats.q.count);
  assert.deepEqual(deep.qs[1], { date: '2026-05-01', site: 'Hilltop', men: 2, fngs: 1 });
  assert.deepEqual(deep.aos.map(a => [a.site, a.posts, a.first, !!a.event]), [['Divento', 9, '2025-08-01', false], ['Hilltop', 1, '2026-05-01', false], ['CSAUP', 1, '2026-07-01', true]]);
  assert.deepEqual(deep.mates[0], { name: 'Bo', posts: 3, first: { date: '2025-08-01', site: 'Divento' }, sites: [{ site: 'Divento', posts: 3 }] });
  assert.deepEqual(deep.eh, [{ name: 'New One', posts: 1, since: '2026-05-01', brought: ['New Two'] }]);
  assert.doesNotMatch(JSON.stringify(deep), /Kid/);
  const few = dig('New One', rows, [person('New One')]).deep;
  assert.deepEqual(few.log, [{ date: '2026-05-01', site: 'Hilltop', men: ['Alex'] }]);
});

test('Clear EH misspellings reach the right man, both ways; unsure ones stay as written', () => {
  const rows = [row('Milk Man', '2026-01-05'), row('Glass', '2026-01-05'), row('New One', '2026-02-01', { fng: true }), row('New Two', '2026-02-01', { fng: true })];
  const roster = [person('Milk Man'), person('Glass'), person('New One', 'Milkman'), person('New Two', 'Glass 2.0')];
  assert.deepEqual(build('Milk Man', rows, roster).eh, { count: 1, men: [{ name: 'New One', posts: 1 }] });
  assert.equal(build('New One', rows, roster).fng.ehBy, 'Milk Man');
  assert.equal(build('Glass', rows, roster).eh, null);
  assert.equal(build('New Two', rows, roster).fng.ehBy, 'Glass 2.0');
});

test('Region leaders and AO Q counts skip a day-one Q when another man is credited', () => {
  const s = region([row('Newt', '2026-10-29', { fng: true, q: true }), row('Vet', '2026-10-29', { q: true }), row('Solo', '2026-10-30', { fng: true, q: true })]);
  assert.deepEqual(s.leaders, { count: 2, first: 2 });
  assert.equal(s.aos[0].qs, 2);
});

const A = load('lib/wrappedAo');
const aos = (name, rows, siteQ) => A.buildAos({ rows, people: [person('Alex'), person('Newt')], sites: [{ ...site('Divento'), siteQ }, { ...site('CSAUP', false), siteQ: 'Alex' }], asOf: ASOF, loadedAt: '' }, name);

test('Only the man in the Q column gets the site section, and only for active AOs', () => {
  const rows = [row('Alex', '2026-01-05', { q: true }), row('Bo', '2026-01-05'), row('Bo', '2026-01-12', { q: true }), row('Newt', '2026-01-12', { fng: true }), row('Alex', '2026-02-01', { site: 'CSAUP' }), row('Bo', '2025-12-30'), row('Kid (<18)', '2026-01-12')];
  const [ao, ...more] = aos('Alex', rows, ' alex ');
  assert.equal(more.length, 0);
  assert.deepEqual([ao.site, ao.posts, ao.workouts, ao.men, ao.average, ao.his, ao.firstPosts, ao.qs, ao.firstQs], ['Divento', 4, 2, 3, 2, 1, 1, 2, 2]);
  assert.deepEqual(ao.regulars, [{ name: 'Bo', posts: 2 }, { name: 'Newt', posts: 1 }]);
  assert.deepEqual(ao.top, [{ date: '2026-01-05', men: 2, qs: ['Alex'] }, { date: '2026-01-12', men: 2, qs: ['Bo'] }]);
  assert.doesNotMatch(JSON.stringify(ao), /Kid/);
  assert.deepEqual(aos('Bo', rows, 'Alex'), []);
  assert.deepEqual(aos('Alex', rows, undefined), []);
});

test('Two site Qs in one cell both get the section', () => {
  const rows = [row('Alex', '2026-01-05'), row('Bo', '2026-01-05')];
  assert.deepEqual(aos('Alex', rows, 'Alex / Bo')[0].with, ['Bo']);
  assert.deepEqual(aos('Bo', rows, 'Alex and Bo')[0].with, ['Alex']);
  assert.deepEqual(aos('Al', rows, 'Alex and Bo'), []);
});
