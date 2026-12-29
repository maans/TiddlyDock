// The whole TiddlyDock app, built like a release, plus the media part. Opening page,
// loader, recent files, creating and autosave are TiddlyDock's own code, unchanged.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),zlib=require('node:zlib'),assert=require('node:assert/strict');
const {build}=require('../../scripts/release/build.cjs');
const FILES=['App.js','Browser.js','DriveStore.js','Filvalg.html','Kode.js','Media.js','ReleaseInfo.js','appsscript.json'];
function once(text,from,to){assert(text.split(from).length===2,'Source changed: '+String(from).slice(0,60));return text.replace(from,()=>to);}
module.exports=function assemble({root,out,users,bundle}){
 const release=path.join(root,'build/shared-release');
 build({root,output:release,commit:'0'.repeat(40)});
 const read=x=>fs.readFileSync(path.join(release,x),'utf8'),proto=x=>fs.readFileSync(path.join(root,'experiments/media-upload',x),'utf8');
 let app=read('App.js');
 // Two accounts only. Every entry point asks for the user first.
 app=once(app,"  if (!email) throw new Error('Log ind med den Google-konto, der skal åbne wikien.');\n","  if (!email) throw new Error('Log ind med den Google-konto, der skal åbne wikien.');\n  if (!MEDIA_TEST_USERS.includes(dockHash_(email))) throw new Error('Denne konto er ikke med i testen.');\n");
 app=once(app,'dockBrowserScript_().replace','(dockBrowserScript_()+mediaUnpack_()).replace');
 app=once(app,"return html.replace(/<\\/head\\s*>/i,injected+'</head>');","return html.replace(/<\\/head\\s*>/i,()=>injected+'</head>');");
 // Open documents would point at this temporary address, so none are created.
 app=once(app,'function dockEnsureCompanion(request) {',"function dockEnsureCompanion() { dockUser_(); return {ok:false,message:'Ikke i testudgaven'}; }\nfunction dockEnsureCompanionOff_(request) {");
 const legacy=read('LegacyApi.js'),url=/function olavWebAppUrl_\(\) \{[\s\S]*?\n\}\n/.exec(legacy)[0];
 const media=[
  'const MEDIA_TEST_USERS='+JSON.stringify(users)+';',url,
  'function mediaUnpack_(){return Utilities.ungzip(Utilities.newBlob(Utilities.base64Decode('+JSON.stringify(zlib.gzipSync(bundle).toString('base64'))+'),"application/gzip")).getDataAsString("UTF-8");}',
  proto('MediaUpload.js').split('function dockMediaReservePrototype')[0],proto('RangeRead.js'),proto('ResumableHost.js')].join('\n');
 const manifest=JSON.parse(read('appsscript.json'));manifest.webapp={executeAs:'USER_ACCESSING',access:'ANYONE'};
 const files={'App.js':app,'Media.js':media,'appsscript.json':JSON.stringify(manifest,null,2)};
 for(const x of FILES)if(!files[x])files[x]=read(x);
 // Tells the browser tab apart from the released TiddlyDock.
 files['Kode.js']=once(files['Kode.js'],".setTitle('TiddlyDock')",".setTitle('TiddlyDock medietest')");
 fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
 for(const [name,text] of Object.entries(files)){if(name.endsWith('.js'))new vm.Script(text,{filename:name});fs.writeFileSync(path.join(out,name),text);}
 const all=FILES.filter(x=>x.endsWith('.js')).map(x=>files[x]).join('\n'),open=[...all.matchAll(/^function (\w+)\(([^)]*)\)/gm)].map(m=>m[1]).filter(x=>!x.endsWith('_'));
 console.log('TiddlyDock with media assembled',open.length);
 return open;
};
module.exports.FILES=FILES;
