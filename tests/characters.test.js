/* Run: node --test tests/  (no dependencies) */
const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('child_process');

require('../shared/buddy-core.js');
require('../browser/defaults.js');
const { CHARACTERS, svg, CSS } = globalThis.DeskBuddy;
const DB = globalThis.DB;

const NEW = { dash: 'Dash', kaze: 'Kaze', stella: 'Stella', rio: 'Rio', reel: 'Reel' };
const OLD_FREE = ['mika', 'arjun', 'zoe', 'capy', 'axo', 'boo', 'boba', 'ducky'];
const PRO = ['bolt', 'mochi', 'nova', 'kage'];

function wellFormed(markup) {
  try { execFileSync('xmllint', ['--noout', '-'], { input: markup, stdio: ['pipe', 'ignore', 'pipe'] }); return true; } catch (e) {
    if (e.code === 'ENOENT') return true; // xmllint not installed: skip the XML check
    return false;
  }
}

test('the five new buddies exist, are free and have the right names', () => {
  for (const [id, name] of Object.entries(NEW)) {
    assert.ok(CHARACTERS[id], id + ' missing');
    assert.strictEqual(CHARACTERS[id].pro, false);
    assert.strictEqual(CHARACTERS[id].name, name);
  }
});

test('every character renders a well-formed SVG with the shared parts', () => {
  for (const id of Object.keys(CHARACTERS)) {
    const m = svg(id);
    assert.ok(wellFormed(m), id + ' SVG is not well-formed');
    for (const part of ['db-all', 'db-head', 'db-arm-l', 'db-arm-r', 'db-bottle', 'db-leg-l']) assert.ok(m.includes(part), id + ' lacks ' + part);
    assert.ok(m.includes('class="db-c-' + id + '"'), id + ' lacks its root class');
  }
});

test('signature parts are drawn', () => {
  assert.match(svg('dash'), /#14a3a0/);
  assert.match(svg('stella'), /db-wand-star/);
  assert.match(svg('rio'), /db-earpiece/);
  assert.match(svg('reel'), /db-clap-bar/);
  for (const k of ['db-dash-hop', 'db-lean', 'db-ear-blink', 'db-clap', '.db-wand-star']) assert.ok(CSS.includes(k), 'CSS lacks ' + k);
});

test('unknown ids fall back to Mika in the drawing', () => {
  assert.ok(svg('nobody').includes('aria-label="Mika"'));
});

test('DB.merge keeps new ids and drops unknown or pro ones', () => {
  for (const id of Object.keys(NEW).concat(OLD_FREE)) assert.strictEqual(DB.merge({ character: id }).character, id);
  assert.strictEqual(DB.merge({ character: 'unknown' }).character, 'mika');
  for (const id of PRO) assert.strictEqual(DB.merge({ character: id }).character, 'mika');
});

test('DB.merge and svg ignore inherited keys like constructor and __proto__', () => {
  const bad = ['constructor', 'toString', '__proto__', 'hasOwnProperty', 'valueOf'];
  for (const id of bad) {
    assert.strictEqual(DB.merge({ character: id }).character, 'mika', id + ' should fall back to mika');
    assert.strictEqual(DB.merge({ charm: id }).charm, 'none', id + ' should not pass as a charm');
    assert.ok(svg(id).includes('aria-label="Mika"'), id + ' should draw Mika');
  }
  assert.strictEqual(DB.merge(JSON.parse('{"character":"__proto__"}')).character, 'mika');
  assert.strictEqual(DB.merge({ character: 42 }).character, 'mika');
});

test('Stella wand star spins once on cheer, not forever', () => {
  assert.ok(CSS.includes('.is-cheer .db-wand-star{animation:db-spin .8s linear 1}'));
  assert.ok(!/db-wand-star\{[^}]*infinite/.test(CSS));
});

test('VS Code enum lists every free character', () => {
  const enumIds = require('../vscode/package.json').contributes.configuration.properties['deskbuddy.character'].enum;
  for (const id of OLD_FREE.concat(Object.keys(NEW))) assert.ok(enumIds.includes(id), id + ' missing from enum');
});
