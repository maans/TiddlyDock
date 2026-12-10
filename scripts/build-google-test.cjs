const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const out = path.join(root, 'build/google-test');
fs.mkdirSync(out, {recursive: true});
let reference = fs.readFileSync(path.join(root, 'reference/2026-12-09/OlavAutoSave.js'), 'utf8');
reference = reference.replace("const OLAV_AUTOSAVE_FILE_ID = 'REDACTED_REFERENCE_FILE_ID';",
  "function dockGoogleReferenceFileId_() {return PropertiesService.getScriptProperties().getProperty('DOCK_GOOGLE_TEST_FILE_ID');}")
  .replaceAll('OLAV_AUTOSAVE_FILE_ID', 'dockGoogleReferenceFileId_()');
const source = [fs.readFileSync(path.join(root, 'src/DriveStore.js'), 'utf8'), reference,
  fs.readFileSync(path.join(root, 'tests/google/Runner.js'), 'utf8')].join('\n\n');
new vm.Script(source);
fs.writeFileSync(path.join(out, 'Code.js'), source);
fs.copyFileSync(path.join(root, 'migration/appsscript.json'), path.join(out, 'appsscript.json'));
const escaped = source.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
fs.writeFileSync(path.join(out, 'source.html'), '<!doctype html><meta charset="utf-8"><title>TiddlyDock test source</title>' +
  '<h1>TiddlyDock – isolated Google integration test</h1><p>Copy this source into the isolated test project only.</p>' +
  '<textarea aria-label="Testkode" style="width:95vw;height:75vh">' + escaped + '</textarea>');
console.log('Built Google test runner. No push or execution performed.');
