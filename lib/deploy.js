'use strict';

const fs = require('fs');
const path = require('path');

function deploySkill({ skillDir, skillName, targetRoot }) {
  const link = path.join(targetRoot, skillName);
  const result = { link, action: 'linked', backup: null };

  let stat = null;
  try {
    stat = fs.lstatSync(link);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }

  if (stat) {
    if (stat.isSymbolicLink()) {
      if (fs.readlinkSync(link) === skillDir) {
        result.action = 'skipped';
        return result;
      }
      fs.unlinkSync(link);
    } else {
      const backup = `${link}.bak`;
      if (fs.existsSync(backup)) {
        throw new Error(`${link} exists and ${backup} already exists; resolve manually.`);
      }
      fs.renameSync(link, backup);
      result.backup = backup;
    }
  }

  fs.symlinkSync(skillDir, link, 'dir');
  return result;
}

function deploy({ skillsDir, targets, log = console.log }) {
  const summary = { linked: 0, backedUp: 0, skipped: 0 };

  for (const targetRoot of targets) {
    fs.mkdirSync(targetRoot, { recursive: true });
  }

  const skillNames = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();

  for (const skillName of skillNames) {
    const skillDir = path.join(skillsDir, skillName);
    for (const targetRoot of targets) {
      const result = deploySkill({ skillDir, skillName, targetRoot });
      if (result.action === 'skipped') {
        summary.skipped += 1;
      } else {
        if (result.backup) {
          summary.backedUp += 1;
          log(`backed up: ${result.link} -> ${result.backup}`);
        }
        log(`linked: ${result.link} -> ${skillDir}`);
        summary.linked += 1;
      }
    }
  }

  return summary;
}

module.exports = { deploy, deploySkill };
