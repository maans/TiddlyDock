const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
function browser(options={}) {
 const pending=[],timers=new Map(),nodes=[],tiddlers={A:{fields:{title:'A',text:'original'}}};let counter=0,listener;
 const nativeSave=function nativeSave(){};
 const downloads=[];
 const downloadSaver={info:{name:'download'},save(text,method,callback,options){
  downloads.push({text,method,options});callback(null);return true;
 }};
 const document={body:{appendChild:n=>nodes.push(n),insertBefore:n=>nodes.unshift(n)},head:{appendChild:n=>nodes.push(n)},createElement:()=>({appendChild:n=>nodes.push(n),style:{},attributes:{},setAttribute(k,v){this.attributes[k]=v;}})};
 const wiki={each:fn=>Object.entries(tiddlers).forEach(([name,t])=>fn(t,name)),getTiddler:n=>tiddlers[n],getTiddlerText:(name,fallback)=>name==='$:/language'?(options.language||'$:/languages/da-DK'):(tiddlers[name]?.fields.text??fallback),
  addEventListener:(event,fn)=>{listener=fn;},renderTiddler:()=> '<!doctype html><html><script class="tiddlywiki-tiddler-store">'+JSON.stringify(tiddlers)+'</script></html>'};
 const run={withSuccessHandler(fn){this.success=fn;return this;},withFailureHandler(fn){this.failure=fn;return this;},dockSaveSession(payload){pending.push({payload,success:this.success,failure:this.failure});}};
 const context=vm.createContext({document,console,Date,JSON,Promise,btoa:s=>Buffer.from(s,'binary').toString('base64'),
  setTimeout:(fn,delay)=>{const id=++counter;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id),setInterval:()=>++counter,clearInterval(){}});
 context.window=context;context.addEventListener=()=>{};context.google={script:{run}};
 context.__TIDDLYDOCK_CONTEXT__={session:'signed-session',baseSha:'a'.repeat(64),fileId:'target-file-123',name:options.name,canEdit:!options.readOnly,waitMs:1000,appUrl:'https://example.invalid/exec'};
 context.$tw={wiki,config:{},saverHandler:{saveWiki:nativeSave,savers:[downloadSaver]},boot:{executedStartupModules:{startup:true}},utils:{each:(obj,fn)=>Object.keys(obj).forEach(k=>fn(obj[k],k))}};
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/Browser.js'),'utf8'),context);context.dockBrowserRuntime_();
 return {context,pending,timers,nodes,nativeSave,downloads,downloadSaver,
  edit(name,text,fields={}){tiddlers[name]={fields:{title:name,text,...fields}};listener({[name]:{normal:true}});},
  async idle(){const entry=[...timers.entries()].find(([,x])=>x.delay===1000);assert.ok(entry);timers.delete(entry[0]);entry[1].fn();await Promise.resolve();await Promise.resolve();},
  state:()=>context.tiddlyDockState()};
}
test('generic controller works without embedded startup tiddlers and preserves native saver',async()=>{
 const b=browser();assert.equal(b.context.$tw.saverHandler.saveWiki,b.nativeSave);
 assert.equal(b.state().waitMs,1000);b.edit('A','ændret 🎵');assert.equal(b.pending.length,0);await b.idle();
 assert.equal(b.pending.length,1);assert.equal(b.pending[0].payload.session,'signed-session');assert.equal(b.pending[0].payload.baseSha,'a'.repeat(64));
 assert.doesNotMatch(b.pending[0].payload.data,/signed-session|__TIDDLYDOCK_CONTEXT__/);
 b.pending[0].success({ok:true,baseSha:'b'.repeat(64)});assert.equal(b.state().status,'saved');assert.equal(b.state().pending,false);
 const timings=JSON.parse(b.nodes.find(n=>n.id==='tiddlydock-save-status').attributes['data-tiddlydock-timings']);
 assert.ok(timings.totalMs>=0);assert.ok(timings.rpcMs>=0);assert.equal(JSON.stringify(timings).includes('signed-session'),false);
});

test('native Save downloads with the current wiki title and leaves Drive state pending',()=>{
 const b=browser({name:'drive-file.html'});
 b.edit('$:/SiteTitle','Silba Ätno 🎵');
 const options={variables:{type:'text/html'}};
 let called=false;
 assert.equal(b.downloadSaver.save('complete wiki','save',err=>{assert.equal(err,null);called=true;},options),true);
 assert.equal(called,true);assert.equal(b.downloads[0].options.variables.filename,'Silba Ätno 🎵.html');
 assert.equal(b.downloads[0].text,'complete wiki');assert.equal(b.downloads[0].options.variables.type,'text/html');
 assert.equal(options.variables.filename,undefined);assert.equal(b.pending.length,0);assert.equal(b.state().pending,true);
 b.edit('$:/SiteTitle','Ny titel');
 b.downloadSaver.save('updated wiki','save',()=>{},{});
 assert.equal(b.downloads[1].options.variables.filename,'Ny titel.html');
});

test('download name fallback, safe filenames, explicit exports and read-only copies',()=>{
 for(const [title,name,expected] of [
  ['', 'Drevnavn.html','Drevnavn.html'],['   ',undefined,'wiki.html'],
  ['Min wiki.html','other.html','Min wiki.html'],['Musik: A/B?','x.html','Musik_ A_B_.html']
 ]){
  const b=browser({name,readOnly:true});b.edit('$:/SiteTitle',title);
  b.downloadSaver.save('wiki','save',()=>{},{});
  assert.equal(b.downloads[0].options.variables.filename,expected);
 }
 const b=browser();const explicit={variables:{filename:'chosen.html',type:'text/html'}};
 b.downloadSaver.save('wiki','save',()=>{},explicit);assert.equal(b.downloads[0].options,explicit);
 const exportOptions={variables:{type:'application/json'}};
 b.downloadSaver.save('[]','download',()=>{},exportOptions);assert.equal(b.downloads[1].options,exportOptions);
});
test('edits made during upload remain pending and save after the first acknowledgement',async()=>{
 const b=browser();b.edit('A','first');await b.idle();b.edit('A','second');await b.idle();assert.equal(b.pending.length,1);
 b.pending[0].success({ok:true,baseSha:'b'.repeat(64)});await Promise.resolve();await Promise.resolve();
 assert.equal(b.pending.length,2);assert.equal(b.pending[1].payload.baseSha,'b'.repeat(64));assert.match(b.pending[1].payload.data,/second/);
 b.pending[1].success({ok:true,baseSha:'c'.repeat(64)});assert.equal(b.state().pending,false);
});
test('stale-file conflict blocks further uploads and preserves dirty state',async()=>{
 const b=browser();b.edit('A','local');await b.idle();b.pending[0].success({ok:false,error:'CONFLICT',message:'newer remote'});
 assert.equal(b.state().blocked,true);assert.equal(b.state().pending,true);b.edit('A','still local');assert.equal(b.pending.length,1);
});
test('draft and navigation changes do not start autosave; read-only mode never uploads',async()=>{
 const b=browser();b.edit("Draft of A",'draft',{'draft.of':'A'});b.edit('$:/StoryList','navigation');assert.equal(b.state().pending,false);assert.equal(b.timers.size,0);
 const r=browser({readOnly:true});r.edit('A','local');await r.idle();assert.equal(r.pending.length,0);assert.equal(r.state().status,'read-only');
});
test('unconfirmed response keeps dirty content; installing twice does not add another controller',async()=>{
 const b=browser(),count=b.nodes.length;b.context.dockBrowserRuntime_();assert.equal(b.nodes.length,count);
 b.edit('A','local');await b.idle();b.pending[0].success({ok:true,baseSha:'bad'});assert.equal(b.state().pending,true);assert.equal(b.state().status,'error');
});

test('autosave messages follow native wiki language and fall back to English for other languages',()=>{
 for(const language of ['$:/languages/en-GB','$:/languages/de-DE','$:/languages/fr-FR','']){
  const b=browser({language:language||'$:/languages/unknown'});
  assert.equal(b.nodes.find(n=>n.id==='tiddlydock-save-status').textContent,'No changes to save');
  b.edit('A','changed');
  assert.equal(b.nodes.find(n=>n.id==='tiddlydock-save-status').textContent,'Changes waiting to save');
 }
 const options={language:'$:/languages/da-DK'},b=browser(options);
 assert.equal(b.nodes.find(n=>n.id==='tiddlydock-save-status').textContent,'Ingen ændringer at gemme');
 options.language='$:/languages/de-DE';b.edit('$:/language',options.language);
 assert.equal(b.nodes.find(n=>n.id==='tiddlydock-save-status').textContent,'Changes waiting to save');
 assert.ok(b.nodes.some(n=>n.textContent==='Files'));
});

