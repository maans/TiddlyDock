/** Isolated Google integration test. Creates its own synthetic file only. */
function runTiddlyDockGoogleTests() {
  const report = {startedAt: new Date().toISOString(), fixtureBytes: 1000000, checks: {}, samples: []};
  let html = dockGoogleFixture_(0);
  const fileId = dockGoogleCreateFixture_(html);
  PropertiesService.getScriptProperties().setProperty('DOCK_GOOGLE_TEST_FILE_ID', fileId);
  report.fixtureId = fileId;
  let baseSha = dockHash_(Utilities.newBlob(html).getBytes());
  function assert_(condition, message) { if (!condition) throw new Error('TEST FAILED: ' + message); }
  function request_(data, sha) {return {fileId: fileId, encoding: 'plain', data: data, baseSha: sha};}
  function meta_() {return dockMetadata_(dockDriveRequest_(fileId, 'metadata'), fileId);}
  console.log('DOCK_GOOGLE_TEST_START ' + JSON.stringify({fixtureBytes: report.fixtureBytes}));
  const initialMeta = meta_();
  report.checks.driveSha256Available = !!dockMetadataSha_(initialMeta);
  assert_(initialMeta.capabilities.canEdit && initialMeta.capabilities.canModifyContent, 'fixture permissions');
  if (dockMetadataSha_(initialMeta)) assert_(dockMetadataSha_(initialMeta) === baseSha, 'initial Drive SHA');

  html = dockGoogleFixture_(1);
  const first = dockSaveWiki(request_(html, baseSha));
  assert_(first.ok && first.baseSha === dockHash_(Utilities.newBlob(html).getBytes()), 'optimized save');
  report.checks.optimizedSave = true;
  report.firstSave = first;
  const stale = dockSaveWiki(request_(dockGoogleFixture_(2), baseSha));
  assert_(stale.error === 'CONFLICT', 'stale version must conflict');
  const actual = dockHash_(dockReadWikiBlob_(fileId).getBytes());
  assert_(actual === first.baseSha, 'conflict must leave content unchanged');
  report.checks.conflictPreservesRemote = true;
  const retry = dockSaveWiki(request_(html, baseSha));
  assert_(retry.ok && retry.alreadySaved && retry.metrics.uploadedBytes === 0, 'idempotent retry');
  report.checks.retryDoesNotUpload = true;
  baseSha = first.baseSha;

  // Force the missing-checksum branch, while still reading/writing real Drive.
  // This is a fallback test, not a claim that Google omitted the field.
  const originalMetadataSha = dockMetadataSha_;
  try {
    dockMetadataSha_ = function () {return null;};
    html = dockGoogleFixture_(3);
    const fallback = dockSaveWiki(request_(html, baseSha));
    assert_(fallback.ok && fallback.metrics.fullReads === 2, 'full SHA-256 fallback');
    report.checks.forcedChecksumFallback = true;
    baseSha = fallback.baseSha;
  } finally {dockMetadataSha_ = originalMetadataSha;}

  // Five observations per path, alternating order and keeping byte counts equal.
  for (let i = 0; i < 10; i++) {
    html = dockGoogleFixture_(10 + i);
    const optimized = i % 2 === 0;
    const started = Date.now();
    const saved = optimized ? dockSaveWiki(request_(html, baseSha)) : olavAutosaveSave(request_(html, baseSha));
    const elapsedMs = Date.now() - started;
    assert_(saved.ok, 'save sample ' + i);
    baseSha = saved.baseSha;
    const sample = {path: optimized ? 'optimized' : 'reference', elapsedMs: elapsedMs,
      metrics: saved.metrics || null};
    report.samples.push(sample);
    console.log('DOCK_GOOGLE_SAMPLE ' + JSON.stringify(sample));
  }
  const finalBytes = dockReadWikiBlob_(fileId).getBytes();
  assert_(dockHash_(finalBytes) === baseSha && finalBytes.length === report.fixtureBytes, 'final content');
  report.checks.finalContent = true;
  for (const name of ['reference', 'optimized']) {
    const sorted = report.samples.filter(function (s) {return s.path === name;})
      .map(function (s) {return s.elapsedMs;}).sort(function (a, b) {return a - b;});
    report[name] = {medianMs: sorted[2], minMs: sorted[0], maxMs: sorted[4], count: sorted.length};
  }
  report.finishedAt = new Date().toISOString();
  report.note = 'Server-side synthetic 1 MB test. Browser transport, TiddlyDrive 2, iPad and another account are not tested.';
  console.log('DOCK_GOOGLE_RESULT ' + JSON.stringify(report));
  return report;
}

function dockGoogleFixture_(revision) {
  const prefix = '<!doctype html><html><head><title>TiddlyDock synthetic test</title></head><body>' +
    '<script class="tiddlywiki-tiddler-store">George Work and the Spokesmen ' +
    String(revision).padStart(10, '0');
  const suffix = '</script></body></html>';
  return prefix + 'x'.repeat(1000000 - prefix.length - suffix.length) + suffix;
}

function dockGoogleCreateFixture_(html) {
  const boundary = 'tiddlydock_test_' + Utilities.getUuid().replace(/-/g, '');
  const metadata = {name: 'TiddlyDock TEST synthetic 1 MB – ' + new Date().toISOString(), mimeType: 'text/html'};
  const body = '--' + boundary + '\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n' +
    JSON.stringify(metadata) + '\r\n--' + boundary + '\r\nContent-Type: text/html; charset=UTF-8\r\n\r\n' +
    html + '\r\n--' + boundary + '--';
  const response = UrlFetchApp.fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id', {
    method: 'post', contentType: 'multipart/related; boundary=' + boundary, payload: body,
    headers: {Authorization: 'Bearer ' + ScriptApp.getOAuthToken()}, muteHttpExceptions: true
  });
  if (response.getResponseCode() !== 200) throw new Error('Could not create synthetic test file (HTTP ' + response.getResponseCode() + ').');
  return dockFileId_(JSON.parse(response.getContentText()).id);
}
