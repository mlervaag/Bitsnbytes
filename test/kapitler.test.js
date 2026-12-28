// Sjekker at alle kapitlene finnes og er koblet til felles navigasjon.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const Felles = require('../felles.js');

const root = path.join(__dirname, '..');

test('alle kapitlene finnes og kaller Felles.init med sin egen id', () => {
  assert.equal(Felles.CHAPTERS.length, 8);
  for (const c of Felles.CHAPTERS) {
    const file = path.join(root, c.file);
    assert.ok(fs.existsSync(file), `${c.file} mangler`);
    const html = fs.readFileSync(file, 'utf8');
    assert.match(html, new RegExp(`Felles\\.init\\('${c.id}'\\)`), `${c.file} kaller ikke Felles.init('${c.id}')`);
    assert.match(html, /<nav id="chapter-nav"><\/nav>/, `${c.file} mangler kapittelnavigasjon`);
    assert.match(html, /<div id="chapter-foot"><\/div>/, `${c.file} mangler forrige/neste`);
    assert.match(html, /<link rel="stylesheet" href="felles.css">/, `${c.file} mangler felles.css`);
  }
});

test('kapittel-id-ene er unike', () => {
  const ids = Felles.CHAPTERS.map(c => c.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('ingen side lenker til en side som ikke finnes', () => {
  const files = fs.readdirSync(root).filter(f => f.endsWith('.html'));
  for (const f of files) {
    const html = fs.readFileSync(path.join(root, f), 'utf8');
    for (const m of html.matchAll(/href="([a-z]+\.html)"/g)) {
      assert.ok(fs.existsSync(path.join(root, m[1])), `${f} lenker til ${m[1]}, som ikke finnes`);
    }
  }
});
