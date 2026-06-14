#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const game = fs.readFileSync(path.join(root, 'src/game.js'), 'utf8');
const contentSource = fs.readFileSync(path.join(root, 'src/content.js'), 'utf8');

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exit(1);
}

const sandbox = { window: {} };
vm.runInNewContext(contentSource, sandbox, { filename: 'src/content.js' });
const content = sandbox.window.BABBLE_BAZAAR_CONTENT;

const tomatoCarrot = content.orders.find((order) => order.id === 'tomato_and_carrot');
if (!tomatoCarrot) fail('missing tomato_and_carrot regression order');

const remaining = tomatoCarrot.targetItemIds.slice();
function deliver(itemId) {
  const index = remaining.indexOf(itemId);
  if (index < 0) return false;
  remaining.splice(index, 1);
  return true;
}

if (!deliver('tomato')) fail('tomato should be accepted as the first partial handoff');
if (remaining.join(',') !== 'carrot') fail(`after tomato, remaining should be carrot; got ${remaining.join(',')}`);
if (!deliver('carrot')) fail('carrot should be accepted as the second partial handoff');
if (remaining.length !== 0) fail(`order should be complete after tomato + carrot; got ${remaining.join(',')}`);

if (!/function\s+inHandoffZone\s*\(/.test(game)) fail('game must define a forgiving inHandoffZone helper');
if (!/inRectCircle\(counterFront,\s*player\.x,\s*player\.y,\s*player\.r \+ 24\)/.test(game)) {
  fail('inHandoffZone should include the visible counter front with generous padding');
}
if (!/if \(player\.holding && inHandoffZone\(\)\)/.test(game)) fail('held-item handoff branch must use inHandoffZone');
if (!/else if \(!inHandoffZone\(\)\)/.test(game)) fail('held-item drop branch must use inHandoffZone');

console.log('PASS: interaction regressions validated.');
