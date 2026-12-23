const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const exports_ = {};
const code = ts.transpileModule(fs.readFileSync(path.join(__dirname, '../lib/wrappedSound.ts'), 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
new Function('exports', code)(exports_);
const { strikeSamples, cartSamples } = exports_;
const peak = (s) => s.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

for (const rate of [44100, 48000])
  test(`sounds are clean at ${rate} Hz`, () => {
    for (const make of [strikeSamples, cartSamples]) {
      const s = make(rate);
      assert.ok(s.every(Number.isFinite));
      assert.ok(peak(s) > 0.5 && peak(s) <= 0.901, 'loud enough, never clipping');
      assert.ok(peak(s.slice(-Math.round(rate * 0.01))) < 0.05, 'ends quietly, so it does not click');
    }
  });

test('the strike hits at once, so it lands with the swing', () => {
  const s = strikeSamples(48000);
  const loudest = s.reduce((best, v, i) => (Math.abs(v) > Math.abs(s[best]) ? i : best), 0);
  assert.ok(loudest < 480, `loudest sample at ${loudest}`);
});
