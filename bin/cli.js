#!/usr/bin/env node
'use strict';

const os = require('os');
const path = require('path');
const { deploy } = require('../lib/deploy');

const REPO_ROOT = path.resolve(__dirname, '..');
const TARGETS = [
  path.join(os.homedir(), '.kimi-code', 'skills'),
  path.join(os.homedir(), '.agents', 'skills'),
];

function usage() {
  console.log('Usage: octo-skills <command>\n\nCommands:\n  deploy   Symlink all skills into local CLI skill directories');
}

const command = process.argv[2];

if (command === 'deploy') {
  try {
    const summary = deploy({
      skillsDir: path.join(REPO_ROOT, 'skills'),
      targets: TARGETS,
    });
    console.log('---');
    console.log(
      `done: ${summary.linked} linked, ${summary.backedUp} backed up, ${summary.skipped} already correct`,
    );
  } catch (err) {
    console.error(`error: ${err.message}`);
    process.exit(1);
  }
} else {
  usage();
  process.exit(command ? 1 : 0);
}
