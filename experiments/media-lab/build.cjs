// Local build only. No deployment, no IDs or credentials in source.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const crypto=require('node:crypto'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../..'),forge=path.resolve(process.argv[2]);
const read=file=>fs.readFileSync(path.resolve(root,file),'utf8');
// LAB_USERS (two SHA-256 values, owner first) builds the shared wiki test instead.
const users=process.env.LAB_USERS?JSON.parse(process.env.LAB_USERS):null;
assert(!users||Array.isArray(users)&&users.length===2&&new Set(users).size===2&&users.every(x=>/^[a-f0-9]{64}$/.test(x)));
const out=path.resolve(root,users?'build/shared-wiki':'build/media-lab');
fs.mkdirSync(out,{recursive:true});
const key=process.env.LAB_KEY;
// The address itself is not needed; the server compares SHA-256 values.
const owner=users?users[0]:process.env.LAB_OWNER_SHA256||(process.env.LAB_OWNER?crypto.createHash('sha256').update(process.env.LAB_OWNER.toLowerCase()).digest('hex'):'');
assert(/^[a-f0-9]{64}$/.test(owner)&&/^[a-f0-9]{16}$/.test(key||''));
const files=['pdf.js','pdf-worker.js'];
for(const [i,name] of files.entries()){
 const src=read(forge+'/plugins/instantwiki/vendor/'+name);
 assert.equal(crypto.createHash('sha256').update(src).digest('hex'),[
 '4c16d74f623721a3558c5f58cecbda395639b2d4009bca57a120d197127808da',
 'dbf93a537161174993a4549944ed83f61064412c75ecc3a82983e434936ca324'][i]);
}
const suite=JSON.parse(read(forge+'/plugins/audiosuite/src/upstream-plugin.json'));
const tiddlers=JSON.parse(suite.text).tiddlers,modules={};
// Only the waveform editor and its helpers. The provider client, the services and
// the configuration (with its key field) are left out completely.
for(const [title,t] of Object.entries(tiddlers))
 if(!/\/(?:transcription-service|index)\.js$/.test(title)&&(title.startsWith(suite.title+'/js/waveform-editor/')||title===suite.title+'/js/audio-utils.js'))
  modules[title]={type:t['module-type'],text:t.text};
assert.equal(Object.keys(modules).length,11);
fs.writeFileSync(path.resolve(root,'build/suite-modules.json'),JSON.stringify({modules,css:tiddlers[suite.title+'/css/waveform-editor.css'].text}));
// TiddlyWiki modules and the pinned PDF.js vendor pair are CommonJS.
const stage=root+'/build/lab-cjs';
for(const rel of ['experiments/media-lab/viewer.js',...files.map(x=>'plugins/instantwiki/vendor/'+x),
 ...['media-reference','direct-media-import','pdf-range','private-pdf-provider','repertoire-private-pdf','private-media-view','private-media-widget','media-access','audiosuite-private'].map(x=>'plugins/media-services/src/'+x+'.js')]){
 fs.mkdirSync(path.dirname(stage+'/'+rel),{recursive:true});
 fs.copyFileSync(forge+'/'+rel,stage+'/'+rel);
}
// Optional buttons that send small local test files through the real file input,
// for browsers where automation cannot use the native file chooser.
function fixtures(){
 const dir=process.env.LAB_FIXTURES;
 if(!dir)return '';
 const types={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',wav:'audio/wav',mp3:'audio/mpeg',mp4:'video/mp4',webm:'video/webm'};
 const data=fs.readdirSync(dir).filter(x=>types[x.split('.').pop()]).sort().map(x=>[x,types[x.split('.').pop()],fs.readFileSync(path.join(dir,x)).toString('base64')]);
 assert(data.length&&data.reduce((n,x)=>n+x[2].length,0)<8e6,'Test files missing or too large to embed');
 return `
 const waitPanel=setInterval(()=>{
  const panel=document.querySelector('#media-lab');if(!panel)return;
  clearInterval(waitPanel);
  for(const [name,type,data] of ${JSON.stringify(data)}){
   const b=document.createElement('button');b.textContent='Test '+name;
   b.onclick=()=>{
    const el=panel.querySelector('input[type=file]');if(el.disabled)return;
    const dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(atob(data),c=>c.charCodeAt(0))],name,{type}));
    el.files=dt.files;el.dispatchEvent(new Event('change'));
   };
   panel.append(b);
  }
 },300);`;
}
const bundle=require('esbuild').buildSync({
 nodePaths:(process.env.NODE_PATH||'').split(path.delimiter).filter(Boolean),stdin:{contents:read(__dirname+'/host.js').replace("'Vælg kun mappen TiddlyDock Media Lab '+LAB_SUFFIX",x=>users?"'Vælg mappen TiddlyDock delt wiki '+LAB_SUFFIX":x)+fixtures(),resolveDir:__dirname},write:false,bundle:true,platform:'browser',minify:true,
 define:{LAB_SUFFIX:JSON.stringify(key.slice(-6))},
 alias:{'lab-viewer':stage+'/experiments/media-lab/viewer.js','suite-modules':path.resolve(root,'build/suite-modules.json'),
 '$:/plugins/huwiki/media-services':stage+'/plugins/media-services/src'}
}).outputFiles[0].text;
// Large wikis: start page, and the save step inside the opened wiki.
const appSource=read('src/App.js')+'\n'+read('src/DriveStore.js'),app=vm.createContext({});vm.runInContext(appSource,app);
fs.writeFileSync(path.resolve(root,'build/wiki-tools.js'),['dockHtmlKind_','dockCheckHtml_','dockWikiSourceTitles_'].map(x=>app[x].toString()).join('\n')+'\nmodule.exports={check:dockCheckHtml_,titles:dockWikiSourceTitles_};');
const pack=entry=>require('esbuild').buildSync({entryPoints:[path.resolve(root,'experiments/large-wiki/'+entry)],write:false,bundle:true,platform:'browser',minify:true,charset:'ascii',alias:{'wiki-tools':path.resolve(root,'build/wiki-tools.js')}}).outputFiles[0].text;
const startScript=pack('start.js').replace(/<\/script/gi,'<\\/script'),saveScript=pack('save.js');
const saveFrom='var payload = await packHtml(html);',saveTo='.dockSaveSession(Object.assign(payload,{session:context.session}));';
function largeBrowser(source){
 const a=source.indexOf(saveFrom),b=source.indexOf(saveTo,a);assert(a>0&&b>a&&source.indexOf(saveFrom,a+1)<0);
 return source.slice(0,a)+`if (largeSave) {
          phases.compressMs=0;phases.rpcStartedAt=Date.now();
          var largeResult=await largeSave({html:html,baseSha:baseSha});
          afterCall(largeResult, seq, sentSnapshot,phases);
          return;
        }
        `+source.slice(a);
}
const seed=read(forge+'/core/empty.html').replace(/(<script class="tiddlywiki-tiddler-store" type="application\/json">\[)/,(_,start)=>start+JSON.stringify({
 title:'Media Lab',text:'Private medier kræver den godkendte TiddlyDock-testvært. En lokal HTML-kopi indeholder kun referencer.'
})+(users?','+JSON.stringify({title:'$:/language',text:'$:/languages/da-DK'}):'')+',');
assert(seed.includes('Private medier kræver'));
function packed(text){return JSON.stringify(zlib.gzipSync(text).toString('base64'));}
const server=[
 users?'':'const LAB_START=labUnpack_('+packed(startScript)+');',
 'const LAB_OWNER='+JSON.stringify(owner)+',LAB_KEY='+JSON.stringify('dock.lab.'+key)+';',
 'function labUnpack_(data){return Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode(data),"application/gzip")).getDataAsString("UTF-8");}',
 users?'const LAB_USERS='+JSON.stringify(users)+',LAB_PAGE='+JSON.stringify(read('experiments/shared-wiki/page.html'))+';':'',
 (users?read('experiments/shared-wiki/server.js'):read(__dirname+'/server.js')).replace('LAB_SEED',()=> 'labUnpack_('+packed(seed)+')'),
 read('src/App.js').split('function dockReadAudio(')[0]
 .replace('function dockOpenWiki(', 'function dockOpenWiki_(')
 .replace('return dockFileId_(data.fileId);','return labWiki_(dockFileId_(data.fileId));')
 .replace('function dockPickerConfig() {','function dockPickerConfig() { labOwner_();')
 .replaceAll('TIDDLYDOCK_SESSION_SECRET','MEDIA_LAB_SESSION_SECRET')
 .replace('dockSaveWiki(', 'dockSaveWiki_(')
 .replace('appUrl:dockAccountUrl_()', "appUrl:ScriptApp.getService().getUrl()")
 .replace(/    try \{dockRememberFile_.*\n/,'')
 .replace("injected+'</head>'","()=>injected+'</head>'")
 .replace('dockBrowserScript_().replace',()=>"(dockBrowserScript_()+labUnpack_("+packed(bundle)+")).replace"),
 read('src/DriveStore.js').replace('function dockSaveWiki(','function dockSaveWiki_('),
  largeBrowser(read('src/Browser.js')).replace('window.__TIDDLYDOCK_STARTED__=true;','window.__TIDDLYDOCK_STARTED__=true;var largeSave=window.__DOCK_LARGE_SAVE__;delete window.__DOCK_LARGE_SAVE__;'),
 read('experiments/media-upload/MediaUpload.js').split('function dockMediaReservePrototype')[0]
 .replace('function dockMediaPrototypeFolder_(folderId) {',"function dockMediaPrototypeFolder_(folderId) { if(!folderId||folderId!==labIds_().folder)throw Error('Wrong lab folder');"),
 read('src/Create.js').replaceAll(/^function (dock\w*[a-zA-Z])\(/gm,'function $1_(').replace(/dockDriveTemplate\(/g,'dockDriveTemplate_('),
 users?'':read('experiments/large-wiki/LargeWiki.js').replace('function dockLargeCommitPrototype(','function dockLargeCommitPrototype_(').replace('script:dockBrowserScript_()',()=>'script:labUnpack_('+packed(saveScript)+')+dockBrowserScript_()'),
 ...['RangeRead','ResumableHost'].map(x=>read('experiments/media-upload/'+x+'.js'))
].join('\n');
new vm.Script(server);
const exposed=Array.from(server.matchAll(/^function (\w+)\(/gm),m=>m[1]).filter(x=>!x.endsWith('_')).sort();
assert.deepEqual(exposed,['doGet','dockPickerConfig','dockSaveSession',...(users?['sharedOpen','sharedSetup']:['labOpen','labLargeCommit','labLargeCreate','labLargeList','labLargeOpen','dockLargeProbePrototype','dockLargeSavePrototype']),...['MediaSelectFolder','MediaLink','MediaMissing','MediaAccept','RangeCheck','RangeRead','RangeGrant','ResumeStart','ResumeDirect','ResumeProbe','ResumeChunk','ResumeConfirm'].map(x=>'dock'+x+'Prototype')].sort());
const manifest=JSON.parse(read('migration/appsscript.json'));
manifest.webapp.access=users?'ANYONE':'MYSELF';
fs.writeFileSync(out+'/appsscript.json',JSON.stringify(manifest,null,2));
fs.writeFileSync(out+'/Lab.js',server);
console.log('Lab build verified',exposed.length);
