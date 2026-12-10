/** Deterministic transfer accounting with simulated Drive, not a latency benchmark. */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {harness,fileId} = require('../tests/helpers/drive-harness.cjs');
const prefix = '<!doctype html><html><head></head><body><script class="tiddlywiki-tiddler-store">George Work and the Spokesmen';
const suffix = '</script></body></html>';
const wiki = prefix + 'x'.repeat(1000000 - prefix.length - suffix.length) + suffix;
const edited = wiki.replace('xxx', 'yyy');
function run(reference) {
  const h = harness({current: wiki});
  if (reference) {
    const source=fs.readFileSync(path.join(__dirname, '../reference/2026-12-09/OlavAutoSave.js'), 'utf8');
    vm.runInContext(source.replace("'REDACTED_REFERENCE_FILE_ID'",JSON.stringify(fileId)),h.context);
  }
  const result = reference ? h.context.olavAutosaveSave(h.request(edited)) : h.context.dockSaveWiki(h.request(edited));
  if (!result.ok) throw Error('Save failed');
  return {
    requests: h.calls.length,
    fullReads: h.calls.filter(c => c.kind === 'content').length,
    fullContentBytes: h.calls.reduce((sum, c) => sum + c.sentBytes + (c.kind === 'content' ? c.receivedBytes : 0), 0),
    responseMetadataBytes: h.calls.filter(c => c.kind !== 'content').reduce((sum, c) => sum + c.receivedBytes, 0)
  };
}
const reference = run(true), optimized = run(false);
console.log(JSON.stringify({fixtureBytes: Buffer.byteLength(wiki), reference, optimized,
  fullContentReductionPercent: 100 * (1 - optimized.fullContentBytes / reference.fullContentBytes),
  note: 'Simulated Drive; bytes and request paths only. No live timing claim.'}, null, 2));
