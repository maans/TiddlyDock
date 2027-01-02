const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {harness,fileId,html,hash}=require('./helpers/drive-harness.cjs');
const other='second-wiki-file-67890',secret={TIDDLYDOCK_SESSION_SECRET:'s'.repeat(40)};
// Several accounts with one script lock, one cache and the same files, as at Google.
function room(options={}) {
 const cache=new Map(),lock={held:false},files={[other]:html};let clock=0;
 return {cache,lock,pass:ms=>{clock+=ms;},user(email,more={}) {
  const h=harness({email,cache,files,properties:secret,...options,...more}),c=h.context;
  for(const n of ['src/Browser.js','src/App.js','src/Create.js','src/Companion.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',n),'utf8'),c);
  c.LockService.getScriptLock=()=>{let mine=false;return {tryLock(){if(lock.held)return false;return mine=lock.held=true;},releaseLock(){if(mine)mine=lock.held=false;}};};
  c.Utilities.sleep=()=>{};c.Date=class extends Date{constructor(...x){x.length?super(...x):super(Date.now()+clock);}static now(){return Date.now()+clock;}};
  const fetch=c.UrlFetchApp.fetch;let during=null;c.UrlFetchApp.fetch=(u,o)=>{if(o.method==='patch'&&during){const f=during;during=null;f();}return fetch(u,o);};
  return {...h,during:f=>{during=f;},session:(id=fileId,edit=true)=>c.dockIssueSession_(id,edit),
   save:(id,text)=>c.dockSaveWiki({fileId:id,baseSha:hash(html),encoding:'plain',data:html.replace('Test',text)}),
   ask(session,tab,x={}){return JSON.parse(JSON.stringify(c.dockPresence({session,tab:tab.padEnd(16,'0'),baseSha:hash(html),baseAt:1,...x})),(k,v)=>k==='who'||k==='titles'&&!v.length?undefined:v);},
   who(session,tab){return c.dockPresence({session,tab:tab.padEnd(16,'0'),baseSha:hash(html)}).others.map(x=>x.who);}};
 }};
}
test('a save does not hold up other wikis, and the same wiki still has one writer',()=>{
 const r=room(),a=r.user('a@example.org'),b=r.user('b@example.org');let heldDuringUpload,otherWiki;
 a.during(()=>{heldDuringUpload=r.lock.held;otherWiki=b.save(other,'B').ok;assert.throws(()=>b.save(fileId,'B'),/optaget/);});
 assert.equal(a.save(fileId,'A').ok,true);assert.equal(heldDuringUpload,false);assert.equal(otherWiki,true);
 assert.equal([...r.cache.keys()].some(k=>k.startsWith('dock-busy:')),false);assert.equal(r.lock.held,false);
});
test('the claim is released after a failure, and nothing is written when it is lost',()=>{
 const r=room(),bad=r.user('a@example.org',{uploadCode:500}),a=r.user('b@example.org');
 assert.throws(()=>bad.save(fileId,'X'));assert.equal(a.save(other,'Y').ok,true);assert.equal(r.cache.size,0);
 const b=r.user('c@example.org'),fetch=b.context.UrlFetchApp.fetch;
 b.context.UrlFetchApp.fetch=(u,o)=>{r.cache.clear();return fetch(u,o);};
 assert.throws(()=>b.save(fileId,'Z'),/optaget/);assert.equal(b.calls.some(x=>x.kind==='upload'),false);
});
test('without a cache the whole save is guarded by the script lock as before',()=>{
 const r=room({noCache:true}),a=r.user('a@example.org');let held;a.during(()=>{held=r.lock.held;});
 assert.equal(a.save(fileId,'A').ok,true);assert.equal(held,true);assert.equal(r.lock.held,false);
});
test('editors see each other; a hidden address and readers stay anonymous',()=>{
 const r=room(),a=r.user('a@example.org'),b=r.user('b@example.org'),c=r.user('c@example.org'),A=a.session(),B=b.session(),C=c.session(fileId,false);
 a.ask(A,'a',{editing:true,title:'Blues'});
 assert.deepEqual(b.ask(B,'b').others,[{self:false,canEdit:true,editing:true,name:'a@example.org',person:'',title:'Blues'}]);
 assert.deepEqual(c.ask(C,'c',{editing:true,title:'X'}).others.map(x=>[x.name,x.title]),[['',''],['','']]);
 assert.deepEqual(a.ask(A,'a',{hidden:true}).others,[{self:false,canEdit:true,editing:false,name:'b@example.org',person:'',title:''},{self:false,canEdit:false,editing:false,name:'',person:'',title:''}]);
 assert.equal(b.ask(B,'b').others[0].name,'');assert.equal([...r.cache.values()].join().includes('c@example.org'),false);
 assert.equal(a.ask(A,'a2').others.find(x=>x.self).self,true);
 assert.equal(a.calls.length+b.calls.length+c.calls.length,0);
 r.pass(151000);assert.deepEqual(a.ask(A,'a').others,[]);
});
test('several tabs of one person carry the same number, without revealing the account',()=>{
 const r=room(),a=r.user('a@example.org'),b=r.user('b@example.org'),c=r.user('c@example.org'),A=a.session(),C=c.session();
 a.ask(A,'a1');a.ask(A,'a2');c.ask(C,'c1');const [x,y,z]=b.who(b.session(),'b');assert.equal(x,y);assert.notEqual(x,z);
});
test('presence follows the signed session, not the request',()=>{
 const r=room(),a=r.user('a@example.org'),b=r.user('b@example.org');
 a.ask(a.session(),'a');assert.deepEqual(b.ask(b.session(other),'b',{fileId}).others,[]);
 assert.throws(()=>b.ask(a.session(),'b'),/konto/);assert.throws(()=>b.ask('x.y','b'),/session/);
});
test('a newer version is reported with the name of the one who saved, before anyone is refused',()=>{
 const r=room(),a=r.user('a@example.org'),b=r.user('b@example.org'),next=html.replace('Test','A');
 assert.equal(a.context.dockSaveSession({session:a.session(),baseSha:hash(html),encoding:'plain',data:next}).ok,true);
 // The accounts read the same file at Google; here the harness keeps one each.
 b.save(fileId,'A');const seen=b.ask(b.session(),'b').newer;
 assert.deepEqual(seen,{sha:hash(next),messages:[],self:false,name:'a@example.org',person:''});
 assert.equal(b.ask(b.session(fileId,false),'c').newer.name,'');
 assert.equal(b.ask(b.session(),'b',{baseSha:hash(next)}).newer,null);
});
test('an old note never raises a false alarm, and changes outside TiddlyDock are found',()=>{
 const r=room(),a=r.user('a@example.org');r.cache.set('dock-saved:'+fileId,JSON.stringify({sha:'e'.repeat(64),name:'old@example.org',at:5}));
 assert.equal(a.ask(a.session(),'a',{baseAt:10}).newer,null);assert.equal(a.calls.length,0);
 assert.equal(a.ask(a.session(),'a',{baseAt:10,check:true}).newer,null);assert.equal(r.cache.has('dock-saved:'+fileId),false);assert.equal(a.calls.length,1);
 assert.deepEqual(a.ask(a.session(),'a',{baseSha:'d'.repeat(64),check:true}).newer,{sha:hash(html),messages:[],self:false,name:'',person:''});
});
test('hiding removes an address already noted, only for that account',()=>{
 const r=room(),a=r.user('a@example.org'),b=r.user('b@example.org'),A=a.session();
 assert.equal(a.context.dockUserChoices_('x').presenceHidden,false);
 a.context.dockSaveSession({session:A,baseSha:hash(html),encoding:'plain',data:html.replace('Test','A')});a.ask(A,'a');b.ask(b.session(),'b');
 a.context.dockSetPresenceHidden({session:A,hidden:true});const all=[...r.cache.values()].join();
 assert.equal(all.includes('a@example.org'),false);assert.equal(all.includes('b@example.org'),true);assert.equal(a.context.dockUserChoices_('x').presenceHidden,true);
});
test('the name from Drive is shown to editors, asked for once, and not for hidden accounts',()=>{
 const r=room(),a=r.user('a@example.org',{userName:'Anna Andersen'}),b=r.user('b@example.org'),q=r.user('q@example.org',{userName:'Hidden Name'}),A=a.session(),B=b.session();
 a.ask(A,'a');a.ask(A,'a');assert.equal(a.names.asked,1);assert.equal(b.ask(B,'b').others[0].person,'Anna Andersen');
 assert.equal(b.ask(b.session(fileId,false),'c').others.some(x=>x.person),false);
 q.ask(q.session(),'q',{hidden:true});assert.equal(q.names.asked,0);
 a.context.dockSetPresenceHidden({session:A,hidden:true});assert.equal([...r.cache.values()].join().includes('Anna'),false);
});
test('the one who came first to a tiddler is told apart, without any call to Drive',()=>{
 const r=room(),a=r.user('a@example.org'),b=r.user('b@example.org'),c=r.user('c@example.org'),A=a.session(),B=b.session(),on={editing:true,titles:['Blues']};
 a.ask(A,'a',on);r.pass(5000);assert.deepEqual(b.ask(B,'b',on).others[0].titles,[{title:'Blues',first:true}]);
 r.pass(5000);assert.deepEqual(a.ask(A,'a',on).others[0].titles,[{title:'Blues',first:false}]);assert.deepEqual(b.ask(B,'b',on).others[0].titles,[{title:'Blues',first:true}]);
 assert.equal(c.ask(c.session(fileId,false),'c',on).others.some(x=>x.titles),false);
 a.ask(A,'a',{editing:false});assert.equal(b.ask(B,'b',on).others[0].titles,undefined);assert.equal(a.calls.length+b.calls.length+c.calls.length,0);
});
test('the newest version and a backup need a session for exactly that wiki',()=>{
 const r=room(),a=r.user('a@example.org'),b=r.user('b@example.org'),A=a.session();
 const latest=a.context.dockReadLatest({session:A,plain:true});assert.equal(latest.data,html);assert.equal(latest.sha,hash(html));assert.deepEqual(a.calls.map(x=>x.kind),['content']);
 for(const f of ['dockReadLatest','dockSaveBackup','dockReadBackup','dockDropBackup'])for(const s of [undefined,'x.y',A])assert.throws(()=>b.context[f]({session:s,tab:'t'.repeat(16),data:'{}'}),f);
 for(const data of ['','[]','{"tiddlers":1}'])assert.throws(()=>a.context.dockSaveBackup({session:A,tab:'t'.repeat(16),data}));
});
test('a broken cache never makes a confirmed save look failed',()=>{
 const r=room({noCache:true}),a=r.user('a@example.org');
 assert.equal(a.context.dockSaveSession({session:a.session(),baseSha:hash(html),encoding:'plain',data:html.replace('Test','A')}).ok,true);
});
test('no new Google permissions',()=>{
 assert.deepEqual(JSON.parse(fs.readFileSync(path.join(__dirname,'../migration/appsscript.json'))).oauthScopes.map(x=>x.split('/').pop()),['drive.file','drive.install','script.external_request','userinfo.email']);
});
