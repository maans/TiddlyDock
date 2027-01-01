const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {sha256,digestFiles,verifyArtifact} = require('./artifact.cjs');
function build({root,output,commit}) {
  if (!/^[0-9a-f]{40}$/.test(commit || '')) throw Error('A full GitHub commit SHA is required.');
  fs.rmSync(output,{recursive:true,force:true});
  fs.mkdirSync(output,{recursive:true});
  const sources = ['src/App.js','src/Browser.js','src/DriveStore.js','migration/LegacyApi.js','migration/LegacyStatus.js','migration/Kode.js','migration/Filvalg.html','migration/appsscript.json'];
  for (const source of sources) {
    let content = fs.readFileSync(path.join(root,source),'utf8');
    if(source==='src/App.js')for(const extra of ['src/Create.js','src/Companion.js','src/Presence.js','src/Backup.js'])content+='\n'+fs.readFileSync(path.join(root,extra),'utf8');
    if (source.endsWith('Kode.js')) {
      const marker = /const TIDDLYDOCK_BUILD = '[^']+';/g;
      if ((content.match(marker) || []).length !== 1) throw Error('Missing or ambiguous build marker.');
      content = content.replace(marker,"const TIDDLYDOCK_BUILD = 'git:" + commit + "';");
    }
    if (source.endsWith('appsscript.json')) {
      const app = JSON.parse(content);
      delete app.webapp;
      delete app.executionApi;
      content = JSON.stringify(app,null,2) + '\n';
    }
    fs.writeFileSync(path.join(output,path.basename(source)),content);
  }
  // The server side of the media part in one file; its page side is generated and committed.
  fs.writeFileSync(path.join(output,'Media.js'),['MediaUpload','RangeRead','ResumableHost','Packs'].map(name=>fs.readFileSync(path.join(root,'src/media/server',name+'.js'),'utf8')).join('\n'));
  fs.copyFileSync(path.join(root,'src/MediaPage.js'),path.join(output,'MediaPage.js'));
  fs.writeFileSync(path.join(output,'ReleaseInfo.js'),
    'function dockReleaseInfo() { return ' + JSON.stringify({schema:1,commit}) + '; }\n');
  const hashes = {};
  for (const name of fs.readdirSync(output).sort()) {
    const content = fs.readFileSync(path.join(output,name),'utf8');
    if (name.endsWith('.js')) new vm.Script(content,{filename:name});
    if (name.endsWith('.html')) {
      for (const match of content.matchAll(/<script>([\s\S]*?)<\/script>/g)) new vm.Script(match[1].replace('<?!= bootstrapJson ?>','{"fileId":""}'));
    }
    hashes[name] = sha256(content);
  }
  const manifest = {schema:3,commit,digest:digestFiles(hashes),files:hashes};
  fs.writeFileSync(path.join(output,'release-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  return verifyArtifact(output,commit);
}
if (require.main === module) {
  const root = path.resolve(__dirname,'../..');
  const manifest = build({root,output:path.join(root,'build/release'),commit:process.env.RELEASE_COMMIT});
  console.log('Release artifact verified: ' + manifest.commit + ' (' + Object.keys(manifest.files).length + ' app files).');
}
module.exports = {build};
