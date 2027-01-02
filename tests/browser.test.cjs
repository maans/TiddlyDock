const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
function browser(options={}) {
 const pending=[],timers=new Map(),nodes=[],tiddlers=Object.fromEntries((options.initialTiddlers||[{title:'A',text:'original'}]).map(fields=>[fields.title,{fields}]));let counter=0,listener;
 const shadows=Object.fromEntries((options.shadowTiddlers||[]).map(fields=>[fields.title,{fields}]));
 const nativeSave=function nativeSave(){};
 const downloads=[];
 const downloadSaver={info:{name:'download'},save(text,method,callback,options){
  downloads.push({text,method,options});callback(null);return true;
 }};
 const pressed=[],windowEvents={},latestPending=[];const document={addEventListener:(name,fn)=>{if(/down$/.test(name))pressed.push(fn);},body:{appendChild:n=>nodes.push(n),insertBefore:n=>nodes.unshift(n)},head:{appendChild:n=>nodes.push(n)},createElement:()=>({clicks:0,click(){this.clicks++;},appendChild:n=>nodes.push(n),style:{},attributes:{},setAttribute(k,v){this.attributes[k]=v;},removeAttribute(k){delete this.attributes[k];}})};
 const wiki={addTiddler(){},each:fn=>Object.entries(tiddlers).forEach(([name,t])=>fn(t,name)),getTiddler:n=>tiddlers[n]||shadows[n],tiddlerExists:n=>Object.prototype.hasOwnProperty.call(tiddlers,n),getTiddlerText:(name,fallback)=>name==='$:/language'?(options.language||'$:/languages/da-DK'):(tiddlers[name]?.fields.text??fallback),
  addEventListener:(event,fn)=>{listener=fn;},renderTiddler:()=> '<!doctype html><html><script class="tiddlywiki-tiddler-store">'+JSON.stringify(tiddlers)+'</script></html>'};
 const mediaPending=[];
 const run={dockPickerConfig(){this.success({projectNumber:'123',apiKey:'test-only-key',oauthToken:'test-only-token'});},dockReadMedia(payload){mediaPending.push({payload,success:this.success,failure:this.failure});},withSuccessHandler(fn){this.success=fn;return this;},withFailureHandler(fn){this.failure=fn;return this;},dockSaveSession(payload){pending.push({payload,success:this.success,failure:this.failure});}};
 const context=vm.createContext({document,console,Date,JSON,Promise,Blob,Uint8Array,atob:s=>Buffer.from(s,'base64').toString('binary'),btoa:s=>Buffer.from(s,'binary').toString('base64'),
  setTimeout:(fn,delay)=>{const id=++counter;timers.set(id,{fn,delay});return id;},clearTimeout:id=>timers.delete(id),setInterval:()=>++counter,clearInterval(){}});
 context.window=context;context.addEventListener=(name,fn)=>{windowEvents[name]=fn;};if(options.syncBridge){context.DOMParser=function(){};run.dockReadLatest=function(payload){latestPending.push({payload,success:this.success,failure:this.failure});};}context.google={script:{run}};
 context.__TIDDLYDOCK_CONTEXT__={session:'signed-session',account:options.account||'test@example.invalid',baseSha:'a'.repeat(64),fileId:'target-file-123',name:options.name,canEdit:!options.readOnly,waitMs:1000,appUrl:'https://example.invalid/exec',sourceTiddlerTitles:'sourceTiddlerTitles' in options?options.sourceTiddlerTitles:['A']};
 context.$tw={rootWidget:options.rootWidget,wiki,config:{},saverHandler:{saveWiki:nativeSave,savers:[downloadSaver]},boot:{executedStartupModules:{startup:true}},utils:{each:(obj,fn)=>Object.keys(obj).forEach(k=>fn(obj[k],k))}};
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/Browser.js'),'utf8'),context);context.dockBrowserRuntime_();
 return {pressed,context,pending,mediaPending,windowEvents,latestPending,timers,nodes,nativeSave,downloads,downloadSaver,
  edit(name,text,fields={}){tiddlers[name]={fields:{title:name,text,...fields}};if(listener)listener({[name]:{normal:true}});},
  remove(name){delete tiddlers[name];if(listener)listener({[name]:{normal:true,deleted:true}});},
  hasSaveListener:()=>typeof listener==='function',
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
test('missing a second source store blocks autosave before any save RPC',()=>{
 const {harness,fileId}=require('./helpers/drive-harness.cjs');
 const source='<html><head></head><body>'+['A','B'].map(title=>'<script class="tiddlywiki-tiddler-store" type="application/json">'+JSON.stringify([{title,text:'source'}])+'</script>').join('')+'</body></html>';
 const h=harness({current:source});
 for(const name of ['src/Browser.js','src/App.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',name),'utf8'),h.context);
 const result=h.context.dockOpenWiki({fileId,plain:true});
 const sourceContext=JSON.parse(result.data.match(/window.__TIDDLYDOCK_CONTEXT__=(.*?);/)[1]);
 for(const language of ['$:/languages/da-DK','$:/languages/en-GB']) {
  const b=browser({sourceTiddlerTitles:sourceContext.sourceTiddlerTitles,language,shadowTiddlers:[{title:'B',text:'A shadow must not hide missing source data'}]});
  assert.equal(b.state().status,'incomplete');assert.equal(b.state().missingTiddlerCount,1);
  assert.equal(b.hasSaveListener(),false);b.edit('A','edit after partial boot');
  assert.equal(b.pending.length,0);assert.equal(b.timers.size,0);
  assert.equal(b.context.$tw.saverHandler.saveWiki,b.nativeSave);
  assert.match(b.nodes.find(n=>n.id==='tiddlydock-save-status').textContent,language.endsWith('da-DK')?/Automatisk gemning er slået fra.*Genindlæs/:/Autosave is disabled.*Reload/);
 }
});
test('complete multiple stores, a small empty wiki and legacy contexts still save normally',async()=>{
 for(const options of [
  {initialTiddlers:[{title:'A',text:'first'},{title:'B',text:'second'}],sourceTiddlerTitles:['A','B']},
  {initialTiddlers:[{title:'$:/core',text:'core'}],sourceTiddlerTitles:['$:/core']},
  {initialTiddlers:[],sourceTiddlerTitles:[]},
  {sourceTiddlerTitles:null}
 ]) {
  const b=browser(options);assert.equal(b.state().status,'idle');assert.equal(b.hasSaveListener(),true);
  b.edit('Note','saved');await b.idle();assert.equal(b.pending.length,1);
 }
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
test('what a plugin keeps beside a draft does not save the wiki, but the finished tune does',async()=>{
 const draft="Draft of 'En/Blues'",side='$:/huwiki/abc/recording-sync/'+encodeURIComponent(draft),plain='$:/huwiki/abc/bends/'+draft;
 // One left from earlier lies before its draft in the wiki.
 const b=browser({initialTiddlers:[{title:'A',text:'x'},{title:side,text:'old'},{title:draft,text:'d','draft.of':'En/Blues'}]});
 for(const title of [side,plain]){b.edit(title,'helper');assert.equal(b.state().pending,false,title);}
 b.remove(draft);b.remove(side);b.remove(plain);assert.equal(b.state().pending,false);assert.equal(b.timers.size,0);assert.equal(b.pending.length,0);
 b.edit('$:/huwiki/abc/recording-sync/En%2FBlues','real');assert.equal(b.state().pending,true);await b.idle();assert.equal(b.pending.length,1);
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
 assert.ok(b.nodes.some(n=>n.textContent==='Overview'));
});


test('media bridge is lazy, account scoped and returns exact bytes without saving wiki',async()=>{
 const b=browser(),c=browser({account:'other@example.invalid'});
 assert.notEqual(b.context.tiddlyDockMedia.scope,c.context.tiddlyDockMedia.scope);
 assert.equal(b.mediaPending.length,0);
 const ref={id:'test-media-file-123',revision:'a'.repeat(64),mime:'application/pdf',size:5};
 const promise=b.context.tiddlyDockMedia.read(ref);
 assert.equal(b.mediaPending.length,1);
 assert.equal(b.mediaPending[0].payload.session,'signed-session');
 b.mediaPending[0].success({revision:ref.revision,mimeType:ref.mime,size:5,base64:Buffer.from('%PDF-').toString('base64')});
 assert.equal(await (await promise).text(),'%PDF-');
 assert.equal(b.pending.length,0);
 await assert.rejects(b.context.tiddlyDockMedia.read({...ref,mime:'text/html'}),/Invalid media reference/);
 const mismatch=b.context.tiddlyDockMedia.read(ref);
 b.mediaPending[1].success({revision:'b'.repeat(64),mimeType:ref.mime,size:5,base64:'AAAA'});
 await assert.rejects(mismatch,/mismatch/);
});

test('media Picker selects only registered file with list view and a bounded dialog',async()=>{
 const b=browser(),calls={},ref={id:'test-media-file-123',mime:'application/pdf'};
 const view={setMimeTypes(x){calls.mime=x;return this;},setMode(x){calls.mode=x;return this;},setFileIds(x){calls.fileIds=x;return this;}};
 const picker={ViewId:{DOCS:'docs'},DocsViewMode:{LIST:'list'},DocsView:function(){return view;},Action:{PICKED:'picked',CANCEL:'cancel'},Response:{DOCUMENTS:'docs'},Document:{ID:'id'}};
 picker.PickerBuilder=function(){for(const key of ['setAppId','setDeveloperKey','setOAuthToken','setOrigin','setTitle','addView'])this[key]=()=>this;
 this.setSize=(w,h)=>{calls.size=[w,h];return this;};this.setCallback=fn=>{calls.callback=fn;return this;};this.build=()=>({setVisible(v){calls.visible=v;}});};
 b.context.google.picker=picker;b.context.location={origin:'https://test.invalid'};b.context.innerWidth=1024;b.context.innerHeight=768;
 const result=b.context.tiddlyDockMedia.authorize(ref);
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(calls.size,[900,650]);assert.equal(calls.fileIds,ref.id);assert.equal(calls.mode,'list');assert.equal(calls.mime,'application/pdf');assert.equal(calls.visible,true);
 calls.callback({action:'picked',docs:[{id:ref.id}]});await result;
 const wrong=b.context.tiddlyDockMedia.authorize(ref);await new Promise(resolve=>setImmediate(resolve));calls.callback({action:'picked',docs:[{id:'wrong-file'}]});
 await assert.rejects(wrong,/does not match/);
});

test('the refresh button saves first and then opens the same wiki again in the whole window',async()=>{
 const make=options=>{const listeners={'tm-browser-refresh':['core']};
  return {listeners,root:{eventListeners:listeners,addEventListener(type,fn){(listeners[type]=listeners[type]||[]).push(fn);}}};};
 const wired=options=>{const w=make(),b=browser({...options,rootWidget:w.root});return {b,press:()=>w.listeners['tm-browser-refresh'].forEach(fn=>fn({})),listeners:w.listeners};};
 const opened=b=>b.nodes.filter(n=>n.target==='_top'&&/fileId=/.test(n.href||''));
 let {b,press,listeners}=wired({});
 assert.equal(listeners['tm-browser-refresh'].length,1);assert.equal(typeof listeners['tm-browser-refresh'][0],'function');
 press();assert.equal(opened(b).length,1);assert.match(opened(b)[0].href,/^https:\/\/example\.invalid\/exec\?fileId=target-file-123&lang=/);assert.equal(opened(b)[0].clicks,1);
 // A plugin was just installed: Drive must have it before the page is left.
 ({b,press}=wired({}));b.edit('$:/plugins/x','new');press();await Promise.resolve();await Promise.resolve();
 assert.equal(b.pending.length,1);assert.equal(opened(b).length,0);
 b.pending[0].success({ok:true,baseSha:'b'.repeat(64)});
 const next=[...b.timers.entries()].find(([,x])=>x.delay===250);next[1].fn();assert.equal(opened(b).length,1);
 // Drive refuses: stay, so that nothing is lost.
 ({b,press}=wired({}));b.edit('A','mine');press();await Promise.resolve();await Promise.resolve();
 b.pending[0].success({ok:false,error:'CONFLICT',message:'x'});[...b.timers.values()].find(x=>x.delay===250).fn();assert.equal(opened(b).length,0);assert.equal(b.state().blocked,true);
});

test('the yellow bar has no save button where TiddlyDock saves by itself, and keeps it without write access',()=>{
 const style=b=>b.nodes.find(n=>n.id==='tiddlydock-reload-bar');
 assert.match(style(browser({})).textContent,/save-button-dynamic\)\{display:none\}/);assert.match(style(browser({language:'$:/languages/da-DK'})).textContent,/TiddlyDock gemmer selv/);
 assert.equal(style(browser({readOnly:true})),undefined);
});

test('the menu starts with a copy button; the link carries neither account nor session',()=>{
 for(const language of ['$:/languages/da-DK','$:/languages/en-GB'])for(const readOnly of [false,true]){
  const b=browser({language,readOnly}),d=b.context.document,copied=[];
  const button=b.nodes.find(n=>n.id==='tiddlydock-copy-link'),title=()=>b.nodes.map(n=>n.textContent);
  assert.ok(button);assert.ok(title().includes(language.endsWith('da-DK')?'Kopiér link':'Copy link'));
  button.focus=()=>{};d.body.removeChild=()=>{};
  const make=d.createElement;d.createElement=()=>Object.assign(make(),{select(){copied.push(this.value);},setSelectionRange(){}});
  d.execCommand=()=>true;button.onclick();
  assert.deepEqual(copied,['https://example.invalid/exec?fileId=target-file-123']);
  assert.ok(title().includes(language.endsWith('da-DK')?'Linket er kopieret ✓':'Link copied ✓'));
  assert.equal(b.pending.length,0);assert.equal(b.state().pending,false);
 }
});
test('a press outside the open menu closes it; a press inside does not',()=>{
 const b=browser(),bar=b.nodes.find(n=>n.id==='tiddlydock-toolbar'),panel=b.nodes.find(n=>n.id==='tiddlydock-toolbar-content');
 const toggle=b.nodes.find(n=>n.attributes?.['aria-controls']===panel.id),inside={};bar.contains=x=>x===inside;
 const press=target=>b.pressed.forEach(fn=>fn({target}));
 assert.ok(b.pressed.length);toggle.onclick();assert.equal(panel.hidden,false);
 press(inside);assert.equal(panel.hidden,false);
 press({});assert.equal(panel.hidden,true);assert.equal(toggle.attributes['aria-expanded'],'false');
 press({});assert.equal(panel.hidden,true);
});

test('Forge comment fetch bridge invokes the existing latest-version RPC exactly once and only when supported',()=>{
 const b=browser({syncBridge:true});let accepted=0;
 const event={cancelable:true,preventDefault(){accepted++;}};
 b.windowEvents['forge:request-sync'](event);assert.equal(accepted,1);assert.equal(b.latestPending.length,1);
 assert.equal(b.latestPending[0].payload.session,'signed-session');
 b.windowEvents['forge:request-sync'](event);assert.equal(accepted,1);assert.equal(b.latestPending.length,1);
 const legacy=browser();legacy.windowEvents['forge:request-sync'](event);assert.equal(accepted,1);
});
