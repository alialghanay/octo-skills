'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { deploy } = require('../lib/deploy');

function makeSandbox(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'octo-test-'));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const skillsDir = path.join(root, 'skills');
  const target = path.join(root, 'target');
  fs.mkdirSync(path.join(skillsDir, 'alpha'), { recursive: true });
  fs.writeFileSync(path.join(skillsDir, 'alpha', 'SKILL.md'), 'name: alpha\n');
  return { root, skillsDir, target };
}

const noop = () => {};

test('links a skill into an empty target', (t) => {
  const { skillsDir, target } = makeSandbox(t);
  const summary = deploy({ skillsDir, targets: [target], log: noop });
  assert.equal(summary.linked, 1);
  assert.equal(fs.lstatSync(path.join(target, 'alpha')).isSymbolicLink(), true);
  assert.equal(fs.readlinkSync(path.join(target, 'alpha')), path.join(skillsDir, 'alpha'));
});

test('backs up an existing real directory to <name>.bak before linking', (t) => {
  const { skillsDir, target } = makeSandbox(t);
  fs.mkdirSync(path.join(target, 'alpha'), { recursive: true });
  fs.writeFileSync(path.join(target, 'alpha', 'old.md'), 'old\n');
  const summary = deploy({ skillsDir, targets: [target], log: noop });
  assert.equal(summary.backedUp, 1);
  assert.equal(fs.readFileSync(path.join(target, 'alpha.bak', 'old.md'), 'utf8'), 'old\n');
  assert.equal(fs.lstatSync(path.join(target, 'alpha')).isSymbolicLink(), true);
});

test('throws when both the target and its .bak already exist', (t) => {
  const { skillsDir, target } = makeSandbox(t);
  fs.mkdirSync(path.join(target, 'alpha'), { recursive: true });
  fs.mkdirSync(path.join(target, 'alpha.bak'), { recursive: true });
  assert.throws(() => deploy({ skillsDir, targets: [target], log: noop }), /resolve manually/);
  assert.equal(fs.lstatSync(path.join(target, 'alpha')).isDirectory(), true);
});

test('is idempotent: second run skips correct links', (t) => {
  const { skillsDir, target } = makeSandbox(t);
  deploy({ skillsDir, targets: [target], log: noop });
  const summary = deploy({ skillsDir, targets: [target], log: noop });
  assert.equal(summary.skipped, 1);
  assert.equal(summary.linked, 0);
});

test('replaces a symlink pointing at the wrong source', (t) => {
  const { root, skillsDir, target } = makeSandbox(t);
  fs.mkdirSync(target, { recursive: true });
  fs.symlinkSync(path.join(root, 'elsewhere'), path.join(target, 'alpha'), 'dir');
  const summary = deploy({ skillsDir, targets: [target], log: noop });
  assert.equal(summary.linked, 1);
  assert.equal(fs.readlinkSync(path.join(target, 'alpha')), path.join(skillsDir, 'alpha'));
});

test('deploys every skill directory and reports combined counts', (t) => {
  const { skillsDir, target } = makeSandbox(t);
  fs.mkdirSync(path.join(skillsDir, 'beta'));
  const summary = deploy({ skillsDir, targets: [target], log: noop });
  assert.equal(summary.linked, 2);
  assert.deepEqual(
    fs.readdirSync(target).sort(),
    ['alpha', 'beta'],
  );
});
