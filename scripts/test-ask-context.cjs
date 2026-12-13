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
const { askContext } = load('lib/askContext.ts');
const ctx = (path, query = '') => askContext(path, new URLSearchParams(query));

test('Ask about this view names the AO or PAX on screen and pre-fills the question', () => {
  const ao = ctx('/data/aos', 'ao=The Quarry&weeks=13');
  assert.equal(ao.label, 'AO: The Quarry');
  assert.equal(ao.prefix, 'At The Quarry, ');
  assert.ok(ao.suggestions.every((s) => s.includes('The Quarry')));

  const pax = ctx('/data', 'period=all&pax=Hammer');
  assert.equal(pax.label, 'PAX: Hammer');
  assert.equal(pax.prefix, 'For Hammer, ');
});

test('Attendance context lists the view, AO, and period; other pages get their own questions', () => {
  assert.equal(ctx('/data', 'view=kotter&period=year&year=2026&site=The Quarry').label, 'Attendance: Kotter list · The Quarry · 2026');
  assert.equal(ctx('/data', 'view=raw&period=month&year=2026&month=11').label, 'Attendance: Raw attendance · November 2026');
  assert.equal(ctx('/data').label, 'Attendance: PAX stats');
  for (const [path, label] of [['/data/trends', 'Trends'], ['/data/milestones', 'Milestones'], ['/data/community', 'Community'], ['/eh-challenge', 'EH Challenge']]) {
    const c = ctx(path);
    assert.equal(c.label, label);
    assert.equal(c.prefix, '');
    assert.ok(c.suggestions.length >= 3);
  }
});

test('EH person pages read the name from the path, and bad encodings fall back to the leaderboard context', () => {
  assert.equal(ctx('/eh-challenge/person/Gravel%20Pit', 'period=challenge').label, 'EH Challenge: Gravel Pit');
  assert.equal(ctx('/eh-challenge/person/%E0%A4%A').label, 'EH Challenge');
});
