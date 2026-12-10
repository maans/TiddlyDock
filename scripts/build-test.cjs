const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const out = path.join(root, 'build/test');
const sources = ['src/App.js','src/Browser.js','src/DriveStore.js', 'migration/LegacyApi.js', 'migration/LegacyStatus.js',
  'migration/Kode.js', 'migration/Filvalg.html', 'migration/appsscript.json'];
// Recreate only this generated directory; never copy local credentials or reference exports.
fs.rmSync(out, {recursive: true, force: true});
fs.mkdirSync(out, {recursive: true});
for (const source of sources) {
  let content = fs.readFileSync(path.join(root, source), 'utf8');
  if(source==='src/App.js')for(const extra of ['src/Create.js','src/Companion.js'])content+='\n'+fs.readFileSync(path.join(root,extra),'utf8');
  if (source.endsWith('.js')) new vm.Script(content, {filename: source});
  if (source.endsWith('.html')) {
    for (const match of content.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(match[1].replace('<?!= bootstrapJson ?>','{"fileId":""}'));
  }
  if (source.endsWith('.json')) JSON.parse(content);
  fs.writeFileSync(path.join(out, path.basename(source)), content);
}
console.log('Prepared eight validated files in build/test. No push or deployment performed.');
