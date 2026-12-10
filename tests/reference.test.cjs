const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const zlib = require('node:zlib');

const dir = path.join(__dirname, '../reference/2026-12-09');
const html = '<!doctype html><html><head></head><body><script class="tiddlywiki-tiddler-store">' +
  'George Work and the Spokesmen' + 'x'.repeat(2500) + '</script></body></html>';
const hash = text => crypto.createHash('sha256').update(text).digest('hex');
function blob(value) {
  const bytes = typeof value === 'string' ? Buffer.from(value) : Buffer.from(value);
  return {getBytes: () => [...bytes], getDataAsString: () => bytes.toString('utf8')};
}
function harness(options = {}) {
  let current = html;
  const calls = [];
  let released = 0;
  const context = vm.createContext({
    ScriptApp: {getOAuthToken: () => 'test-only-token', getService: () => ({getUrl: () => 'https://example.test/exec'})},
    Session: {getEffectiveUser: () => ({getEmail: () => 'test@example.invalid'})},
    PropertiesService: {getScriptProperties: () => ({getProperty: () => ''})},
    LockService: {getScriptLock: () => ({tryLock: () => options.lock !== false, releaseLock: () => released++})},
    Utilities: {
      DigestAlgorithm: {SHA_256: 'sha256'},
      computeDigest: (_, bytes) => [...crypto.createHash('sha256').update(Buffer.from(bytes)).digest()],
      newBlob: blob,
      base64Encode: bytes => Buffer.from(bytes).toString('base64'),
      base64Decode: text => [...Buffer.from(text, 'base64')],
      gzip: b => blob(zlib.gzipSync(Buffer.from(b.getBytes()))),
      ungzip: b => blob(zlib.gunzipSync(Buffer.from(b.getBytes())))
    },
    UrlFetchApp: {fetch(url, opts) {
      calls.push({url, method: opts.method, bytes: opts.payload ? opts.payload.length : 0});
      const code = opts.method === 'patch' ? (options.patchCode || 200) : (options.getCode || 200);
      if (opts.method === 'patch' && code === 200) current = Buffer.from(opts.payload).toString('utf8');
      return {getResponseCode: () => code, getContent: () => [...Buffer.from(current)]};
    }}
  });
  for (const name of ['OlavEta.js', 'OlavAutoSave.js']) {
    vm.runInContext(fs.readFileSync(path.join(dir, name), 'utf8'), context, {filename: name});
  }
  return {context, calls, current: () => current, released: () => released};
}
const request = data => ({encoding: 'plain', data, baseSha: hash(html)});

test('reference JavaScript, loader and injected browser script parse', () => {
  for (const name of ['Kode.js', 'OlavAutoSave.js', 'OlavEta.js']) {
    new vm.Script(fs.readFileSync(path.join(dir, name), 'utf8'), {filename: name});
  }
  const loader = fs.readFileSync(path.join(dir, 'Filvalg.html'), 'utf8');
  for (const match of loader.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(match[1]);
  new vm.Script(harness().context.olavEtaScript_());
});

test('load reads Drive once, preserves Drive bytes and transports gzip', () => {
  const h = harness();
  const result = h.context.olavDriveLoadWiki();
  const decoded = zlib.gunzipSync(Buffer.from(result.data, 'base64')).toString('utf8');
  assert.equal(result.ok, true);
  assert.equal(h.calls.length, 1);
  assert.equal(h.calls[0].method, 'get');
  assert.equal(h.current(), html);
  assert.ok(decoded.includes(hash(html)));
  assert.ok(decoded.includes('tiddlywiki-tiddler-store'));
  assert.equal(result.transportBytes, Buffer.from(result.data, 'base64').length);
});

test('plain fallback reads Drive once and includes opening hash', () => {
  const h = harness();
  const result = h.context.olavDriveLoadWikiPlain();
  assert.equal(result.encoding, 'plain');
  assert.ok(result.data.includes(hash(html)));
  assert.equal(h.calls.length, 1);
});

test('normal save requires GET + PATCH + GET and confirms matching bytes', () => {
  const h = harness();
  const changed = html.replace('xxx', 'yyy');
  const result = h.context.olavAutosaveSave(request(changed));
  assert.equal(result.ok, true);
  assert.equal(result.baseSha, hash(changed));
  assert.deepEqual(h.calls.map(x => x.method), ['get', 'patch', 'get']);
  assert.equal(h.current(), changed);
  assert.equal(h.released(), 1);
});

test('gzip save uses the same three Drive requests after decompression', () => {
  const h = harness();
  const changed = html.replace('xxx', 'zzz');
  const r = request(zlib.gzipSync(Buffer.from(changed)).toString('base64'));
  r.encoding = 'gzip-base64';
  assert.equal(h.context.olavAutosaveSave(r).ok, true);
  assert.deepEqual(h.calls.map(x => x.method), ['get', 'patch', 'get']);
});

test('identical retry reads once and avoids another write', () => {
  const h = harness();
  const result = h.context.olavAutosaveSave(request(html));
  assert.equal(result.alreadySaved, true);
  assert.deepEqual(h.calls.map(x => x.method), ['get']);
});

test('stale base hash returns conflict and never writes', () => {
  const h = harness();
  const r = request(html.replace('xxx', 'yyy'));
  r.baseSha = 'a'.repeat(64);
  const result = h.context.olavAutosaveSave(r);
  assert.equal(result.error, 'CONFLICT');
  assert.deepEqual(h.calls.map(x => x.method), ['get']);
  assert.equal(h.current(), html);
  assert.equal(h.released(), 1);
});

test('Drive rejects a read-only write without a false success', () => {
  const h = harness({patchCode: 403});
  assert.throws(() => h.context.olavAutosaveSave(request(html.replace('xxx', 'yyy'))), /HTTP 403/);
  assert.equal(h.current(), html);
  assert.equal(h.released(), 1);
});

test('inaccessible file requests Picker', () => {
  for (const getCode of [403, 404]) {
    const h = harness({getCode});
    const result = h.context.olavDriveLoadWiki();
    assert.equal(result.ok, false);
    assert.equal(result.needsPicker, true);
    assert.deepEqual(h.calls.map(x => x.method), ['get']);
  }
});

test('incomplete HTML is rejected before any Drive request', () => {
  const h = harness();
  assert.throws(() => h.context.olavAutosaveSave(request('<html>broken</html>')), /Intet er skrevet/);
  assert.equal(h.calls.length, 0);
});

test('invalid opening hash is rejected before any Drive request', () => {
  const h = harness();
  assert.throws(() => h.context.olavAutosaveSave({encoding: 'plain', data: html}), /åbningsversion/);
  assert.equal(h.calls.length, 0);
});

test('lock timeout cannot write', () => {
  const h = harness({lock: false});
  assert.throws(() => h.context.olavAutosaveSave(request(html)), /optaget/);
  assert.equal(h.calls.length, 0);
});

test('published reference matches provenance and contains only a redacted target', () => {
  const manifest = JSON.parse(fs.readFileSync(path.join(dir, 'provenance.json')));
  for (const file of manifest.files) {
    assert.equal(hash(fs.readFileSync(path.join(dir, file.path))), file.published_sha256);
    assert.equal(file.matches_previous_local_VisTWSite, true);
  }
  assert.match(fs.readFileSync(path.join(dir, 'OlavAutoSave.js'), 'utf8'),
    /const OLAV_AUTOSAVE_FILE_ID = 'REDACTED_REFERENCE_FILE_ID';/);
});
