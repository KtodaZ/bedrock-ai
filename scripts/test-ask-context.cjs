const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
function load(file) {
  const exports = {};
  const js = ts.transpileModule(fs.readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  new Function('require', 'exports', js)(require, exports);
  return exports;
}
const { askContext, legacyTabTarget } = load('lib/askContext.ts');
const ctx = (path, query = '') => askContext(path, new URLSearchParams(query));

test('Ask about this view names the AO or PAX on screen and pre-fills the question', () => {
  const ao = ctx('/data/aos', 'ao=The Quarry&weeks=13');
  assert.equal(ao.label, 'AO: The Quarry · Last 13 weeks');
  assert.equal(ao.prefix, 'At The Quarry over the last 13 weeks, ');
  assert.ok(ao.suggestions.every((s) => s.includes('The Quarry')));

  const pax = ctx('/data', 'period=all&pax=Hammer');
  assert.equal(pax.label, 'PAX: Hammer');
  assert.equal(pax.prefix, 'For Hammer, ');
});

test('Filtered attendance carries every filter into the label, pre-filled text, and suggested questions', () => {
  const c = ctx('/data', 'view=raw&period=month&year=2026&month=11&site=The Quarry&region=bedrock&flags=fng');
  assert.equal(c.label, 'Attendance: Raw attendance · The Quarry · November 2026 · Bedrock Roster PAX · FNGs');
  assert.equal(c.prefix, 'At The Quarry in November 2026 among Bedrock Roster PAX counting only FNGs, ');
  for (const s of c.suggestions) assert.ok(s.includes('at The Quarry in November 2026 among Bedrock Roster PAX counting only FNGs'), s);
  const custom = ctx('/data', 'period=custom&from=2026-09-01&to=2026-09-30');
  assert.equal(custom.prefix, 'From 2026-09-01 to 2026-09-30, ');
  assert.equal(ctx('/data').label, 'Attendance: PAX stats');
  assert.equal(ctx('/data').prefix, '');
  assert.equal(ctx('/data/aos', 'ao=Divento&weeks=26').prefix, 'At Divento over the last 26 weeks, ');
  assert.equal(ctx('/data/trends', 'ao=Divento&ao=The Quarry&weeks=52').label, 'Trends · Divento, The Quarry · Last 52 weeks');
  for (const [path, label] of [['/data/trends', 'Trends'], ['/data/milestones', 'Milestones'], ['/data/community', 'Community'], ['/eh-challenge', 'EH Challenge']]) {
    const plain = ctx(path);
    assert.equal(plain.label, label);
    assert.equal(plain.prefix, '');
    assert.ok(plain.suggestions.length >= 3);
  }
  assert.ok(ctx('/eh-challenge', 'period=year').suggestions.every((s) => !s.includes('2026 EH Challenge')));
});

test('Old chat-first home links keep their filters, profile, and section when redirected', () => {
  const target = (q, hash) => legacyTabTarget(new URLSearchParams(q), hash);
  assert.equal(target('tab=data&view=raw&site=The Quarry&pax=Hammer', '#calendar-heading'), '/data?view=raw&site=The+Quarry&pax=Hammer#calendar-heading');
  assert.equal(target('tab=eh&period=year&sort=fngs&search=Gr'), '/eh-challenge?period=year&sort=fngs&search=Gr');
  assert.equal(target('tab=data'), '/data');
  assert.equal(target('tab=chat'), null);
  assert.equal(target(''), null);
});

test('EH person pages read the name from the path, and bad encodings fall back to the leaderboard context', () => {
  assert.equal(ctx('/eh-challenge/person/Gravel%20Pit', 'period=challenge').label, 'EH Challenge: Gravel Pit');
  assert.equal(ctx('/eh-challenge/person/Gravel%20Pit', 'period=challenge').prefix, 'For Gravel Pit in the 2026 EH Challenge, ');
  assert.equal(ctx('/eh-challenge/person/%E0%A4%A').label, 'EH Challenge');
});
