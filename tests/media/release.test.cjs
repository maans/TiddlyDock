const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),os=require('node:os'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'../..'),{digest,out}=require('../../scripts/media/build.cjs'),{build}=require('../../scripts/release/build.cjs');
function app(property){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'dock-media-'));build({root,output:dir,commit:'a'.repeat(40)});
 const logged=[],blob=b=>({getBytes:()=>b,getDataAsString:()=>Buffer.from(b).toString('utf8')});
 const c=vm.createContext({console:{error:x=>logged.push(x)},PropertiesService:{getScriptProperties:()=>({getProperty:k=>k==='TIDDLYDOCK_MEDIA'?property:null})},
  Utilities:{base64Decode:s=>Buffer.from(s,'base64'),newBlob:blob,ungzip:b=>blob(zlib.gunzipSync(b.getBytes()))}});
 for(const f of fs.readdirSync(dir).filter(x=>x.endsWith('.js')))vm.runInContext(fs.readFileSync(path.join(dir,f),'utf8'),c);
 fs.rmSync(dir,{recursive:true});
 return {c,logged,html:()=>c.dockPrepareHtml_({getDataAsString:()=>'<!doctype html><html><head><meta name="application-name" content="TiddlyWiki"><script class="tiddlywiki-tiddler-store" type="application/json">[]</script></head><body>TiddlyWiki $tw</body></html>'},{session:'s',canEdit:true})};
}
test('the committed page code is built from the sources',()=>{assert.match(fs.readFileSync(out,'utf8'),new RegExp('DOCK_MEDIA_SOURCES="'+digest()+'"'),'run scripts/media/build.cjs');});
test('the switch gives back exactly the page without media, and refuses calls',()=>{
 const on=app(null),off=app(' OFF ');off.c.dockCheckHtml_=on.c.dockCheckHtml_=()=>{};
 const a=on.html(),b=off.html();assert(a.length>b.length+20000);assert(a.startsWith(b.slice(0,b.indexOf('</script></head>'))));assert(!b.includes('tiddlydock-media-file'));assert(a.includes('tiddlydock-media-file'));
 for(const x of [on,off]){x.c.dockUser_=()=>'me';x.c.dockHash_=()=>'h';}assert.equal(on.c.dockMediaUser_(),'h');assert.throws(()=>off.c.dockMediaUser_(),/slået fra/);
});
test('a wiki opens even if the media part cannot be unpacked',()=>{const x=app(null);x.c.dockCheckHtml_=()=>{};x.c.Utilities.ungzip=()=>{throw Error('broken');};const h=x.html();assert(h.includes('</head>')&&!h.includes('tiddlydock-media-file'));assert.equal(x.logged.length,1);});
test('PDF.js is not part of every opened wiki',()=>{const x=app(null);x.c.dockCheckHtml_=()=>{};assert(!x.html().includes('GlobalWorkerOptions'));assert(x.html().length<150000);const code=zlib.gunzipSync(Buffer.from(vm.runInContext('DOCK_MEDIA_PDF',x.c),'base64')).toString();assert(code.includes('GlobalWorkerOptions'));});
