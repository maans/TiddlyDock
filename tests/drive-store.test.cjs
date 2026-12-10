const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const zlib = require('node:zlib');
const {harness, fileId, html, hash} = require('./helpers/drive-harness.cjs');
const changed = html.replace('xxx', 'yyy');

test('save validates SHA using metadata and upload receipt, with no full reads', () => {
  const h = harness();
  const result = h.context.dockSaveWiki(h.request(changed));
  assert.equal(result.ok, true);
  assert.equal(result.baseSha, hash(changed));
  assert.equal(result.verification, 'upload-response-sha256');
  assert.deepEqual(h.calls.map(x => x.kind), ['metadata', 'upload']);
  assert.equal(result.metrics.fullReads, 0);
  assert.equal(result.metrics.driveRequests, 2);
  assert.equal(result.metrics.uploadedBytes, Buffer.byteLength(changed));
  assert.equal(h.released(), 1);
  for (const call of h.calls) {
    assert.equal(call.fileId, fileId);
    assert.equal(call.headers.Authorization, 'Bearer test-only-token');
    assert.match(call.url, /supportsAllDrives=true/);
    assert.match(decodeURIComponent(call.url), /sha256Checksum/);
  }
});

test('metadata checksum is never replaced with a weak hash', () => {
  const h = harness({noPreSha: true});
  const result = h.context.dockSaveWiki(h.request(changed));
  assert.equal(result.preflight, 'content-sha256');
  assert.deepEqual(h.calls.map(x => x.kind), ['metadata', 'content', 'upload']);
});

test('missing upload checksum uses a small metadata confirmation first', () => {
  const h = harness({noUploadSha: true});
  const result = h.context.dockSaveWiki(h.request(changed));
  assert.equal(result.verification, 'metadata-sha256');
  assert.deepEqual(h.calls.map(x => x.kind), ['metadata', 'upload', 'metadata']);
  assert.equal(result.metrics.fullReads, 0);
});

test('missing checksums fall back to full SHA-256 before and after upload', () => {
  const h = harness({noPreSha: true, noUploadSha: true, noPostSha: true});
  const result = h.context.dockSaveWiki(h.request(changed));
  assert.equal(result.ok, true);
  assert.equal(result.verification, 'content-sha256');
  assert.deepEqual(h.calls.map(x => x.kind), ['metadata', 'content', 'upload', 'metadata', 'content']);
});

test('conflict stops the upload before content transfer', () => {
  const h = harness();
  const r = h.request(changed);
  r.baseSha = 'a'.repeat(64);
  const result = h.context.dockSaveWiki(r);
  assert.equal(result.error, 'CONFLICT');
  assert.equal(h.current(), html);
  assert.deepEqual(h.calls.map(x => x.kind), ['metadata']);
  assert.equal(h.released(), 1);
});

test('conflict is still caught when metadata has no checksum', () => {
  const h = harness({noPreSha: true});
  const r = h.request(changed);
  r.baseSha = 'a'.repeat(64);
  assert.equal(h.context.dockSaveWiki(r).error, 'CONFLICT');
  assert.deepEqual(h.calls.map(x => x.kind), ['metadata', 'content']);
});

test('second writer with stale opening SHA cannot overwrite first writer', () => {
  const h = harness();
  assert.equal(h.context.dockSaveWiki(h.request(changed)).ok, true);
  const result = h.context.dockSaveWiki(h.request(html.replace('xxx', 'zzz')));
  assert.equal(result.error, 'CONFLICT');
  assert.equal(h.current(), changed);
  assert.equal(h.calls.filter(x => x.kind === 'upload').length, 1);
});

test('lost-response retry is acknowledged without another upload', () => {
  const h = harness();
  h.context.dockSaveWiki(h.request(changed));
  const result = h.context.dockSaveWiki(h.request(changed));
  assert.equal(result.alreadySaved, true);
  assert.equal(h.calls.filter(x => x.kind === 'upload').length, 1);
});

for (const options of [{readOnly: true}, {contentRestricted: true}, {missingCapabilities: true}]) {
  test('server denies write when capability is absent: ' + JSON.stringify(options), () => {
    const h = harness(options);
    assert.throws(() => h.context.dockSaveWiki(h.request(changed)), /skriveadgang/);
    assert.deepEqual(h.calls.map(x => x.kind), ['metadata']);
    assert.equal(h.released(), 1);
  });
}

for (const options of [{metadataCode: 403}, {metadataCode: 500}, {fetchThrows: 'metadata'},
  {invalidJson: true}, {wrongId: true}, {trashed: true}, {mimeType: 'application/pdf'},
  {noPreSha: true, contentCode: 500}]) {
  test('failed preflight cannot write: ' + JSON.stringify(options), () => {
    const h = harness(options);
    assert.throws(() => h.context.dockSaveWiki(h.request(changed)));
    assert.equal(h.calls.some(x => x.kind === 'upload'), false);
    assert.equal(h.current(), html);
    assert.equal(h.released(), 1);
  });
}

test('an upload rejection is never reported as saved', () => {
  const h = harness({uploadCode: 403});
  assert.throws(() => h.context.dockSaveWiki(h.request(changed)), /HTTP 403/);
  assert.equal(h.current(), html);
  assert.equal(h.released(), 1);
});

test('mismatched confirmation is never reported as saved', () => {
  const h = harness({uploadMismatch: true});
  assert.throws(() => h.context.dockSaveWiki(h.request(changed)), /ikke bekræftet/);
  assert.equal(h.released(), 1);
});

test('failed confirmation after upload keeps outcome unconfirmed', () => {
  const h = harness({noUploadSha: true, noPostSha: true, contentCode: 500});
  assert.throws(() => h.context.dockSaveWiki(h.request(changed)), /HTTP 500/);
  assert.equal(h.released(), 1);
});

test('gzip payload and Unicode use the SHA of actual UTF-8 bytes', () => {
  const h = harness();
  const text = changed.replace('yyy', 'æøå🎵');
  const r = h.request(zlib.gzipSync(Buffer.from(text)).toString('base64'));
  r.encoding = 'gzip-base64';
  const result = h.context.dockSaveWiki(r);
  assert.equal(result.baseSha, hash(text));
  assert.equal(h.current(), text);
});

test('invalid file ID, base hash and incomplete HTML cannot reach Drive', () => {
  for (const modify of [r => r.fileId = '../bad?id=1', r => r.baseSha = '', r => r.data = '<html>broken</html>']) {
    const h = harness();
    const r = h.request(changed);
    modify(r);
    assert.throws(() => h.context.dockSaveWiki(r));
    assert.equal(h.calls.length, 0);
  }
});

test('lock timeout cannot reach Drive', () => {
  const h = harness({lock: false});
  assert.throws(() => h.context.dockSaveWiki(h.request(changed)), /optaget/);
  assert.equal(h.calls.length, 0);
  assert.equal(h.released(), 0);
});

test('legacy save RPC delegates without trusting a client-supplied target', () => {
  const h = harness();
  const request = h.request(changed);
  request.fileId = 'different-client-file-123';
  assert.equal(h.context.olavAutosaveSave(request).ok, true);
  assert.ok(h.calls.every(x => x.fileId === fileId));
  assert.equal(request.fileId, 'different-client-file-123');
});

test('missing private target configuration fails without Drive calls', () => {
  const h = harness({properties: {TIDDLYDOCK_FILE_ID: ''}});
  assert.throws(() => h.context.olavDriveLoadWiki(), /fil-ID/);
  assert.equal(h.calls.length, 0);
});

test('legacy load contract and opening token survive; load never writes', () => {
  const h = harness();
  const result = h.context.olavDriveLoadWiki();
  const decoded = zlib.gunzipSync(Buffer.from(result.data, 'base64')).toString('utf8');
  assert.equal(result.ok, true);
  assert.ok(decoded.includes('__OLAV_AUTOSAVE_BASE__="' + hash(html) + '"'));
  assert.deepEqual(h.calls.map(x => x.kind), ['content']);
  assert.equal(h.current(), html);
});

test('plain load fallback and missing-access Picker response survive', () => {
  const h = harness();
  assert.equal(h.context.olavDriveLoadWikiPlain().encoding, 'plain');
  const denied = harness({contentCode: 403});
  assert.equal(denied.context.olavDriveLoadWiki().needsPicker, true);
});

test('injected status script is unchanged and adds no native save override', () => {
  const h = harness();
  const ref = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../reference/2026-12-09/OlavEta.js'), 'utf8'), ref);
  assert.equal(h.context.olavEtaScript_(), ref.olavEtaScript_());
  for (const source of ['src/DriveStore.js', 'migration/LegacyApi.js', 'migration/LegacyStatus.js']) {
    const text = fs.readFileSync(path.join(__dirname, '..', source), 'utf8');
    assert.doesNotMatch(text, /saverHandler\.savers\.(push|unshift)|tm-save-wiki/);
  }
});


test('UTF-8 size and string digest preserve exact Danish, emoji and replacement bytes', () => {
  const h=harness();
  for(const text of ['ASCII','ÆØÅ æøå 🎵','漢字','\uD800','\uDC00','\uD800x','\uD800\uDFFF']) {
    assert.equal(h.context.dockUtf8Size_(text),Buffer.byteLength(text));
    assert.equal(h.context.dockHash_(text),hash(text));
  }
  const content=html.replace('xxx','ÆØÅ æøå 🎵 漢字');
  const result=h.context.dockSaveWiki(h.request(content));
  assert.equal(result.ok,true);
  assert.equal(result.size,Buffer.byteLength(content));
  assert.equal(result.metrics.uploadedBytes,Buffer.byteLength(content));
  assert.equal(h.current(),content);
  assert.equal(result.baseSha,hash(content));
});


test('UTF-8 byte limit rejects multibyte HTML before any Drive request', () => {
  const h=harness();
  const tooLarge=html.replace('xxx','Æ'.repeat(20000000));
  assert.ok(tooLarge.length<40000000);
  assert.throws(()=>h.context.dockSaveWiki(h.request(tooLarge)),/for stor/);
  assert.equal(h.calls.length,0);
  assert.equal(h.current(),html);
});

test('a wiki above the old 9.5 MB limit saves and verifies exact bytes', () => {
  const h=harness(),content=html+'Æ'.repeat(15000000);
  const result=h.context.dockSaveWiki(h.request(content));
  assert.equal(result.ok,true);
  assert.equal(result.size,Buffer.byteLength(content));
  assert.equal(result.baseSha,hash(content));
  assert.equal(h.current(),content);
});

