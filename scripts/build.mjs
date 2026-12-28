import assert from 'node:assert/strict';
import {readFile, readdir, writeFile, mkdir, copyFile} from 'node:fs/promises';
import {listaOffline} from './lista-offline.mjs';

const textTypes = {
  html: 'text/html; charset=utf-8',
  css: 'text/css; charset=utf-8',
  js: 'application/javascript; charset=utf-8',
  json: 'application/json; charset=utf-8',
  svg: 'image/svg+xml'
};

const binaryTypes = {
  webp: 'image/webp',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  mp3: 'audio/mpeg'
};

const MAX_ASSET_BYTES = 2 * 1024 * 1024;
const MAX_TOTAL_BINARY_BYTES = 16 * 1024 * 1024;

function isIgnored(name) {
  return /zone\.identifier$/i.test(name) || name === '.DS_Store' || name === 'Thumbs.db';
}

function validateBinaryMagic(relPath, ext, buf) {
  assert(buf.byteLength > 0, 'Arquivo binário vazio em public: ' + relPath);
  assert(buf.byteLength <= MAX_ASSET_BYTES,
    `Arquivo excede limite (${buf.byteLength} > ${MAX_ASSET_BYTES}): ${relPath}`);
  if (ext === 'png') {
    const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    assert(buf.byteLength >= 8 && buf.subarray(0, 8).equals(sig), 'PNG inválido em public: ' + relPath);
  } else if (ext === 'webp') {
    assert(buf.byteLength >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP',
      'WebP inválido em public: ' + relPath);
  } else if (ext === 'jpg' || ext === 'jpeg') {
    assert(buf.byteLength >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff,
      'JPEG inválido em public: ' + relPath);
  } else if (ext === 'mp3') {
    const hasId3 = buf.byteLength >= 3 && buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33;
    const hasSync = buf.byteLength >= 2 && buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0;
    assert(hasId3 || hasSync, 'MP3 inválido em public: ' + relPath);
  }
}

const gameFiles = {};
const seenLower = new Map();
const binaryOriginals = new Map();
let totalBinaryBytes = 0;

async function walkPublic(dir, prefix = '') {
  const entries = (await readdir(dir, {withFileTypes: true}))
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    if (isIgnored(entry.name)) continue;
    const rel = prefix ? prefix + '/' + entry.name : entry.name;
    const full = dir + '/' + entry.name;
    if (entry.isDirectory()) {
      await walkPublic(full, rel);
      continue;
    }
    if (!entry.isFile()) continue;
    const lower = rel.toLowerCase();
    assert(!seenLower.has(lower), `Conflito de capitalização em public: ${rel} e ${seenLower.get(lower)}`);
    seenLower.set(lower, rel);

    const dot = entry.name.lastIndexOf('.');
    const ext = dot > 0 ? entry.name.slice(dot + 1).toLowerCase() : '';
    if (Object.hasOwn(textTypes, ext)) {
      const raw = await readFile(full);
      gameFiles[rel] = {type: textTypes[ext], body: raw.toString('utf8'), size: raw.byteLength};
    } else if (Object.hasOwn(binaryTypes, ext)) {
      const raw = await readFile(full);
      validateBinaryMagic(rel, ext, raw);
      totalBinaryBytes += raw.byteLength;
      const body = raw.toString('base64');
      assert(Buffer.from(body, 'base64').equals(raw), 'Falha de integridade base64 em: ' + rel);
      gameFiles[rel] = {type: binaryTypes[ext], body, encoding: 'base64', size: raw.byteLength};
      binaryOriginals.set(rel, raw);
    } else {
      assert.fail('Tipo inesperado em public: ' + rel);
    }
  }
}

async function syncVoiceManifest() {
  const falasDir = 'public/assets/audio/falas';
  let clips = [];
  try {
    const entries = await readdir(falasDir, {withFileTypes: true});
    clips = entries
      .filter(entry => entry.isFile() && /^corr-\d{2}\.mp3$/.test(entry.name))
      .map(entry => entry.name.slice(0, -4))
      .sort();
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
  const manifestPath = 'public/falas-manifest.json';
  const nextContent = JSON.stringify({clips}) + '\n';
  let existing = null;
  try { existing = await readFile(manifestPath, 'utf8'); } catch (_) {}
  if (existing !== nextContent) {
    await writeFile(manifestPath, nextContent, 'utf8');
  }
}

// O jogo sem internet usa esta lista; ela acompanha os arquivos de public/ e vai no commit.
async function syncOfflineList() {
  const next = await listaOffline('public');
  const existing = await readFile('public/offline.json', 'utf8').catch(() => null);
  if (existing !== next) await writeFile('public/offline.json', next, 'utf8');
}

await syncVoiceManifest();
await syncOfflineList();
await walkPublic('public');
assert(totalBinaryBytes <= MAX_TOTAL_BINARY_BYTES,
  `Total de assets binários excede limite (${totalBinaryBytes} > ${MAX_TOTAL_BINARY_BYTES}).`);

const lines = await readFile('worker/falas.mjs', 'utf8');
const api = await readFile('worker/narracao.mjs', 'utf8');
const localImport = /^import\s*\{\s*scenes\s*\}\s*from\s*['"]\.\/falas\.mjs['"];?\s*$/m;
assert(localImport.test(api), 'O módulo de narração deve importar o catálogo de falas.');
const entry = await readFile('worker/index.mjs', 'utf8');
const program = [lines, api.replace(localImport, ''), 'const gameFiles = ' + JSON.stringify(gameFiles) + ';', entry].join('\n');

await mkdir('dist/server', {recursive: true});
await mkdir('dist/.openai', {recursive: true});
await writeFile('dist/server/index.js', program);
await copyFile('.openai/hosting.json', 'dist/.openai/hosting.json');

const module = await import('data:text/javascript;base64,' + Buffer.from(program).toString('base64'));
assert.equal(typeof module.default.fetch, 'function');

// Validate compiled worker serves HTML and binary assets cleanly for GET and HEAD.
const homeRes = await module.default.fetch(new Request('http://127.0.0.1/'), {});
assert.equal(homeRes.status, 200);
assert.equal(homeRes.headers.get('content-type'), textTypes.html);
const homeHead = await module.default.fetch(new Request('http://127.0.0.1/', {method: 'HEAD'}), {});
assert.equal(homeHead.status, 200);
assert.equal((await homeHead.arrayBuffer()).byteLength, 0);

for (const [rel, expected] of binaryOriginals) {
  const url = 'http://127.0.0.1/' + rel.split('/').map(encodeURIComponent).join('/');
  const getRes = await module.default.fetch(new Request(url), {});
  assert.equal(getRes.status, 200, 'Falha GET no asset compilado: ' + rel);
  assert.equal(getRes.headers.get('content-type'), gameFiles[rel].type, 'MIME incorreto: ' + rel);
  assert.equal(Number(getRes.headers.get('content-length')), expected.byteLength, 'Content-Length incorreto: ' + rel);
  const actual = Buffer.from(await getRes.arrayBuffer());
  assert(actual.equals(expected), 'Bytes divergentes no Worker para: ' + rel);

  const headRes = await module.default.fetch(new Request(url, {method: 'HEAD'}), {});
  assert.equal(headRes.status, 200, 'Falha HEAD no asset compilado: ' + rel);
  assert.equal(headRes.headers.get('content-type'), gameFiles[rel].type, 'MIME HEAD incorreto: ' + rel);
  assert.equal(Number(headRes.headers.get('content-length')), expected.byteLength, 'Content-Length HEAD incorreto: ' + rel);
  assert.equal((await headRes.arrayBuffer()).byteLength, 0, 'HEAD retornou corpo para: ' + rel);
}

const bundleKB = (Buffer.byteLength(program, 'utf8') / 1024).toFixed(1);
console.log(
  `Jogo e narração compilados. Arquivos do jogo: ${Object.keys(gameFiles).length}` +
  ` (${binaryOriginals.size} binários, ${(totalBinaryBytes / 1024).toFixed(1)} KB; bundle ${bundleKB} KB)`
);
