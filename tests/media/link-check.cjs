// npm run build:release first. The copy button, permalink and permaview, and the links opened by another person.
// node tests/media/link-check.cjs <dir with .png .wav> <screenshots or ""> <empty TiddlyWiki file>
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),https=require('node:https'),os=require('node:os'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),dir=process.argv[2],shots=process.argv[3],owner='owner@example.org',member='member@example.org';
const lab=require('./local-host.cjs')({file:root+'/build/release/App.js',owner}),names=fs.readdirSync(dir),png=names.find(n=>n.endsWith('.png')),wav=names.find(n=>n.endsWith('.wav'));
let done=0;const ok=t=>console.log('ok',++done,'-',t),errors=[];
(async()=>{
 // Without a session for an opened wiki no media call does anything.
 lab.as('stranger@example.org');const open=lab.methods().filter(f=>/^dock(?:Media|Range|Resume)/.test(f));assert.equal(open.length,15,open.join());
 for(const f of open)for(const arg of [{},{session:'x.y'}])assert.throws(()=>lab.call(f,arg),/session/i,f);
 ok('media calls are refused without an opened wiki');
 // The owner's shared folder with an ordinary wiki.
 const seed=fs.readFileSync(process.argv[4]).toString().replace(/(<script class="tiddlywiki-tiddler-store" type="application\/json">\[)/,(_,x)=>x+JSON.stringify({title:'$:/language',text:'$:/languages/da-DK'})+',');
 const folder=lab.add({name:'Bandmappe',mimeType:'application/vnd.google-apps.folder',data:Buffer.alloc(0),shared:true,permissions:['user',member]}),wiki=lab.add({name:'Bandwiki.html',mimeType:'text/html',data:Buffer.from(seed),parents:[folder],shared:true});
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'shared-'));execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=localhost','-keyout',tmp+'/k','-out',tmp+'/c'],{stdio:'ignore'});
 const host='n-local-0lu-script.googleusercontent.com';
 const server=https.createServer({key:fs.readFileSync(tmp+'/k'),cert:fs.readFileSync(tmp+'/c')},(req,res)=>{
  if(req.headers.host==='www.googleapis.com')return lab.browser(req,res);
  if(req.headers.host==='apis.google.com'){res.setHeader('Content-Type','text/javascript');return res.end('');}
  if(req.headers.host!==host||!req.url.startsWith('/?')){res.writeHead(404);return res.end();}
  const q=Object.fromEntries(new URL(req.url,'https://x').searchParams);lab.as(q.as);delete q.as;res.setHeader('Content-Type','text/html; charset=utf-8');res.end(lab.page(q));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server','--host-resolver-rules=MAP * 127.0.0.1:'+server.address().port]});
 global.sharedBrowser=browser;
 const person=async who=>{
  const context=await browser.newContext({viewport:{width:1200,height:850},ignoreHTTPSErrors:true}),offered=[],self={next:null};
  await context.exposeFunction('localRpc',async(method,arg)=>{if(lab.delay())await new Promise(r=>setTimeout(r,lab.delay()));lab.as(who);try{return {value:lab.call(method,arg)};}catch(e){return {error:e.message};}});
  await context.exposeFunction('localChoose',ids=>{if(!ids[0])ids=self.next||[folder];self.next=null;offered.push(ids);lab.picked(ids,who);return ids;});
  await context.addInitScript(()=>{
   const make=(ok,bad)=>new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>make(f,bad):k==='withFailureHandler'?f=>make(ok,f):arg=>{window.localRpc(k,arg).then(r=>r.error?bad&&bad(Error(r.error)):ok&&ok(r.value));}});
   class View{constructor(){return new Proxy(this,{get:(t,k,p)=>k==='ids'?t.ids:k==='setFileIds'?x=>{t.ids=x.split(',');return p;}:()=>p});}}
   class Builder{constructor(){return new Proxy(this,{get:(t,k,p)=>k==='addView'?v=>{t.ids=t.ids||v.ids||[''];return p;}:k==='setCallback'?f=>{t.f=f;return p;}:k==='build'?()=>({setVisible:()=>window.localChoose(t.ids).then(l=>t.f({action:'picked',docs:l.map(id=>({id}))}))}):()=>p});}}
   window.google={script:{run:make(),host:{origin:location.origin}},picker:{DocsView:View,PickerBuilder:Builder,ViewId:{},DocsViewMode:{},Action:{PICKED:'picked',CANCEL:'cancel'},Response:{DOCUMENTS:'docs'},Document:{ID:'id',NAME:'name'},Feature:{}}};
   window.gapi={load:(_,o)=>(o.callback||o)()};
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(who+': '+e.message));
  const visit=(query='fileId='+wiki)=>page.goto('https://'+host+'/?as='+who+'&'+query);
  return Object.assign(self,{page,offered,visit,go:n=>page.getByRole('button',{name:n}).click(),ready:()=>page.waitForFunction(()=>window.tiddlyDockState&&document.querySelector('.dock-media .dock-item')),
   text:t=>page.evaluate(t=>$tw.wiki.getTiddlerText(t),t),write:(title,text)=>page.evaluate(([title,text])=>$tw.wiki.addTiddler({title,text}),[title,text]),
   saved:()=>page.waitForFunction(()=>{const s=tiddlyDockState();return s.status==='saved'&&!s.pending&&!s.busy;},null,{timeout:60000}),
   story:l=>page.evaluate(l=>$tw.wiki.addTiddler({title:'$:/StoryList',list:l}),l),
   async menu(){const t=page.locator('#tiddlydock-toolbar button[aria-controls]');if(await t.getAttribute('aria-expanded')!=='true')await t.click();},
   async upload(name,title){await this.menu();const [c]=await Promise.all([page.waitForEvent('filechooser'),page.locator('.dock-media').getByRole('button',{name:'Upload fil'}).click()]);await c.setFiles({name:title,mimeType:name.endsWith('.png')?'image/png':'audio/wav',buffer:fs.readFileSync(path.join(dir,name))});await page.waitForFunction(t=>$tw.wiki.tiddlerExists(t),title,{timeout:60000});await page.locator('.dock-notice').getByText(title+' ligger nu i Bandmappe (delt)').waitFor();},
   badge:page.locator('.dock-count'),async grant(){await this.menu();await page.locator('.dock-media').getByRole('button',{name:/skal vælges/}).click();},
   async closeMenu(){const t=page.locator('#tiddlydock-toolbar button[aria-controls]');if(await t.getAttribute('aria-expanded')==='true')await t.click();}});
 };

 const a=await person(owner),p=a.page,out=(shots||fs.mkdtempSync(path.join(os.tmpdir(),'links-')))+'/';
 await p.context().grantPermissions(['clipboard-read','clipboard-write']);
 await a.visit('fileId='+wiki+'&authuser='+owner);await a.ready();await p.waitForTimeout(1500);
 await a.menu();
 await p.screenshot({path:out+'menu.png',clip:{x:0,y:0,width:600,height:420}});
 const b=p.locator('#tiddlydock-copy-link');await b.click();await p.waitForTimeout(200);
 await p.screenshot({path:out+'copied.png',clip:{x:0,y:0,width:600,height:420}});
 const link=await p.evaluate(()=>navigator.clipboard.readText());console.log(link,'|',await b.innerText());
 assert.match(link,/\?fileId=/);assert.doesNotMatch(link,/authuser|@|session/);
 await p.evaluate(()=>{document.execCommand=()=>false;navigator.clipboard.writeText=()=>Promise.reject(Error('no'));});
 await b.click();await p.locator('.dock-link').waitFor();assert.equal(await p.locator('.dock-link').inputValue(),link);
 await p.screenshot({path:out+'refused.png',clip:{x:0,y:0,width:600,height:460}});
 await p.setViewportSize({width:390,height:760});await p.screenshot({path:out+'phone.png'});
 assert.equal(await p.evaluate(()=>tiddlyDockState().pending),false);

 await p.setViewportSize({width:1200,height:850});await a.visit();await a.ready();
 await p.evaluate(()=>{window.moves=[];google.script.history={replace:(a,b,c)=>moves.push(b)};
  for(const t of ["Antons vise (kor)","Rock'n'roll & æøå 100%"])$tw.wiki.addTiddler({title:t,text:'x'});
  $tw.wiki.addTiddler({title:'$:/config/ViewToolbarButtons/Visibility/$:/core/ui/Buttons/permalink',text:'show'});});
 await a.story(['Antons vise (kor)',"Rock'n'roll & æøå 100%",'GettingStarted']);await a.saved();
 const bak=await p.evaluate(()=>tiddlyDockState().editSeq);
 // The real buttons: under the arrow of one tiddler, and for all open tiddlers in the tools list.
 const frame=p.locator('.tc-tiddler-frame[data-tiddler-title="Antons vise (kor)"]');await frame.waitFor();
 if(await p.locator('#tiddlydock-toolbar button[aria-controls]').getAttribute('aria-expanded')==='true')await p.locator('#tiddlydock-toolbar button[aria-controls]').click();
 await frame.locator('button.tc-btn-\\%24\\%3A\\%2Fcore\\%2Fui\\%2FButtons\\%2Fpermalink').first().click();await p.waitForTimeout(300);
 await p.screenshot({path:out+'permalink.png'});
 const one=await p.evaluate(()=>navigator.clipboard.readText());console.log('permalink',one);
 await p.evaluate(()=>$tw.rootWidget.dispatchEvent({type:'tm-permaview'}));await p.waitForTimeout(200);
 const all=await p.evaluate(()=>navigator.clipboard.readText());console.log('permaview',all);
 console.log(JSON.stringify(await p.evaluate(()=>[moves,location.href,tiddlyDockState().editSeq])),bak);
 // The recipient opens them.
 const m=await person(member),visitLink=async url=>{await m.visit(url.split('?')[1]);await m.ready();return m.page.evaluate(()=>$tw.wiki.getTiddlerList('$:/StoryList'));};
 lab.picked([wiki],member);
 const s1=await visitLink(one),s2=await visitLink(all),s0=await visitLink(link);console.log(s1,s2,s0);
 assert.deepEqual(s1,['Antons vise (kor)']);assert.deepEqual(s2,['Antons vise (kor)',"Rock'n'roll & æøå 100%",'GettingStarted']);assert.deepEqual(s0,['GettingStarted']);

 // The saved file on its own, outside TiddlyDock: TiddlyWiki's own links as always.
 const saved=lab.data('Bandwiki.html').toString('utf8');assert(saved.includes('Antons vise (kor)')&&!/dock-copy|takePermalink|__TIDDLYDOCK/.test(saved));
 fs.writeFileSync(out+'alone.html',saved);
 const q=await p.context().newPage();await q.goto('file://'+out+'alone.html#Antons%20vise%20(kor)');await q.waitForFunction(()=>window.$tw&&$tw.rootWidget&&$tw.rootWidget.eventListeners['tm-permalink']);await q.waitForTimeout(800);
 const alone=await q.evaluate(()=>{const out=[];const old=$tw.utils.copyToClipboard;$tw.utils.copyToClipboard=x=>out.push(x);for(const type of ['tm-permalink','tm-permaview'])$tw.rootWidget.dispatchEvent({type,tiddlerTitle:'Antons vise (kor)'});return [out,$tw.wiki.getTiddlerList('$:/StoryList'),location.href];});
 assert.equal(alone[0].length,2);assert(alone[0].every(x=>x.startsWith('file://')&&x.includes('#Antons%20vise')),alone[0].join());assert.deepEqual(alone[1],['Antons vise (kor)']);
 assert.deepEqual(errors,[]);console.log('OK');
})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>process.exit());
