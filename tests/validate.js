#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const cp = require('child_process');
const vm = require('vm');

const root = path.resolve(__dirname, '..');
const required = [
  'index.html',
  'src/style.css',
  'src/content.js',
  'src/game.js',
  'assets/audio/manifest.json',
  'assets/audio/audio_manifest.js',
  'scripts/generate_audio.py',
  'package.json'
];
const forbiddenCanvasTextApis = ['fillText', 'strokeText'];
const forbiddenDomTextPatterns = [
  /\.textContent\s*=/,
  /\.innerText\s*=/,
  /\.innerHTML\s*=/
];

function fail(message) {
  console.error(`FAIL: ${message}`);
  process.exitCode = 1;
}

function read(rel) {
  return fs.readFileSync(path.join(root, rel), 'utf8');
}

for (const file of required) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) fail(`missing ${file}`);
}

for (const rel of ['src/content.js', 'src/game.js']) {
  try {
    cp.execFileSync(process.execPath, ['--check', path.join(root, rel)], { stdio: 'pipe' });
  } catch (err) {
    fail(`JavaScript syntax check failed in ${rel}: ${err.stderr?.toString() || err.message}`);
  }
}

const js = read('src/game.js');
for (const forbidden of forbiddenCanvasTextApis) {
  if (js.includes(forbidden)) fail(`visible canvas text API found: ${forbidden}`);
}
for (const pattern of forbiddenDomTextPatterns) {
  if (pattern.test(js)) fail(`runtime DOM text write found: ${pattern}`);
}

const html = read('index.html');
const body = (html.match(/<body[^>]*>([\s\S]*)<\/body>/i) || ['', ''])[1]
  .replace(/<script[\s\S]*?<\/script>/gi, '')
  .replace(/<style[\s\S]*?<\/style>/gi, '')
  .replace(/<[^>]+>/g, '')
  .replace(/\s+/g, '')
  .trim();
if (body) fail(`unexpected visible body text: ${body}`);
if (!html.includes('src/content.js') || html.indexOf('src/content.js') > html.indexOf('src/game.js')) {
  fail('src/content.js must be loaded before src/game.js');
}
if (!html.includes('assets/audio/audio_manifest.js') || html.indexOf('assets/audio/audio_manifest.js') > html.indexOf('src/game.js')) {
  fail('assets/audio/audio_manifest.js must be loaded before src/game.js for file:// play');
}

let manifest = { clips: {} };
try {
  manifest = JSON.parse(read('assets/audio/manifest.json'));
} catch (err) {
  fail(`audio manifest is not valid JSON: ${err.message}`);
}
const clips = manifest.clips || {};
for (const [key, clip] of Object.entries(clips)) {
  if (!clip.phrase || !clip.file) fail(`audio clip ${key} must include phrase and file`);
  const full = path.join(root, clip.file || '');
  if (!fs.existsSync(full)) {
    fail(`missing audio for ${key}: ${clip.file}`);
    continue;
  }
  const size = fs.statSync(full).size;
  if (size < 1000) fail(`audio too small for ${key}: ${size} bytes`);
}

const sandbox = { window: {} };
try {
  vm.runInNewContext(read('src/content.js'), sandbox, { filename: 'src/content.js' });
} catch (err) {
  fail(`content.js failed to evaluate: ${err.message}`);
}
const content = sandbox.window.BABBLE_BAZAAR_CONTENT;
if (!content) fail('content.js did not publish window.BABBLE_BAZAAR_CONTENT');

if (content) {
  const itemIds = new Set();
  for (const item of content.items || []) {
    if (itemIds.has(item.id)) fail(`duplicate item id: ${item.id}`);
    itemIds.add(item.id);
    for (const key of [item.audioKey, item.correctionAudioKey]) {
      if (!clips[key]) fail(`item ${item.id} references missing audio key: ${key}`);
    }
  }
  const globalAudioKeys = [
    content.audio?.positiveAudioKey,
    content.audio?.partialAudioKey,
    content.audio?.levelUpAudioKey,
    content.audio?.handoffAudioKey,
    content.audio?.welcomeAudioKey,
    ...(content.audio?.greetingAudioKeys || []),
    ...(content.audio?.farewellAudioKeys || [])
  ];
  for (const key of globalAudioKeys) {
    if (key && !clips[key]) fail(`missing global audio key: ${key}`);
  }
  const orderIds = new Set();
  for (const order of content.orders || []) {
    if (orderIds.has(order.id)) fail(`duplicate order id: ${order.id}`);
    orderIds.add(order.id);
    if (!clips[order.audioKey]) fail(`order ${order.id} references missing audio key: ${order.audioKey}`);
    if (order.type === 'place' && !order.targetZone) fail(`place order ${order.id} must define targetZone`);
    if (order.type === 'craft' && (!order.station || !order.requiresPrepared)) fail(`craft order ${order.id} must define station and requiresPrepared`);
    if (!order.targetItemIds?.length) fail(`order ${order.id} has no target items`);
    for (const id of order.targetItemIds || []) {
      if (!itemIds.has(id)) fail(`order ${order.id} references missing target item: ${id}`);
    }
  }
  for (const lesson of content.lessons || []) {
    if (!lesson.requestItemIds?.length) fail(`lesson has no request items: ${lesson.id}`);
    if (!lesson.orderIds?.length) fail(`lesson has no order ids: ${lesson.id}`);
    for (const orderId of lesson.orderIds || []) {
      if (!orderIds.has(orderId)) fail(`lesson ${lesson.id} references missing order: ${orderId}`);
    }
    for (const id of [...(lesson.requestItemIds || []), ...(lesson.distractorItemIds || [])]) {
      if (!itemIds.has(id)) fail(`lesson ${lesson.id} references missing item: ${id}`);
    }
  }
}

const packageJson = JSON.parse(read('package.json'));
if (!packageJson.scripts?.validate) fail('package.json must expose npm run validate');
if (!packageJson.scripts?.serve) fail('package.json must expose npm run serve');

if (!process.exitCode) console.log('PASS: Babble Bazaar vertical-slice package validated.');
