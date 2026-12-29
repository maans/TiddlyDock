// Build with LAB_USERS for owner@example.org and member@example.org first.
// node experiments/shared-wiki/browser-check.cjs <dir with .png .wav> <screenshots or ""> <forge clone>
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),https=require('node:https'),os=require('node:os'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),dir=process.argv[2],shots=process.argv[3],owner='owner@example.org',member='member@example.org';
const lab=require('../media-lab/local-host.cjs')({file:root+'/build/shared-wiki/App.js',owner}),names=fs.readdirSync(dir),png=names.find(n=>n.endsWith('.png')),wav=names.find(n=>n.endsWith('.wav'));
let done=0;const ok=t=>console.log('ok',++done,'-',t),errors=[];
(async()=>{
 // Every function the page could call refuses a stranger before touching Drive.
 lab.as('stranger@example.org');const open=lab.methods();assert(open.length>20);
 for(const f of open)if(!['doGet','dockReleaseInfo','dockHtmlKind'].includes(f))assert.throws(()=>lab.call(f,{}),/./,f);
 assert.throws(()=>lab.page(),/ikke med i testen/);assert.throws(()=>lab.call('dockPickerConfig'),/ikke med i testen/);assert.throws(()=>lab.call('dockOpenWiki',{fileId:'LocalFile00000001'}),/ikke med i testen/);
 ok('a third account is refused everywhere');
 // The owner's shared folder with an ordinary wiki.
 const seed=fs.readFileSync(path.join(process.argv[4]||'','core/empty.html')).toString().replace(/(<script class="tiddlywiki-tiddler-store" type="application\/json">\[)/,(_,x)=>x+JSON.stringify({title:'$:/language',text:'$:/languages/da-DK'})+',');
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
 const a=await person(owner),b=await person(member),img=(p,t)=>p.page.locator('.tc-tiddler-frame[data-tiddler-title="'+t+'"] .tc-tiddler-body img[src^="blob:"]');
 await a.visit();await a.ready();await a.upload(png,'Ejerens billede');await a.write('Aftale','Øver tirsdag');await a.saved();
 await a.story(['Ejerens billede']);await img(a,'Ejerens billede').waitFor();
 ok('the owner uploads to the shared folder, is told that it is shared, and can still see the file');
 lab.slow(400);await b.visit();await b.page.locator('#loadPanel').waitFor();if(shots)await b.page.screenshot({path:path.join(shots,'aabning.png')});
 await b.ready();lab.slow(0);assert.deepEqual(b.offered,[[wiki]]);assert.equal(await b.text('Aftale'),'Øver tirsdag');
 await b.badge.waitFor();assert.equal(await b.badge.textContent(),'1');await b.story(['Ejerens billede']);
 await b.page.getByRole('button',{name:'Vælg filen',exact:true}).click();await b.badge.waitFor({state:'detached'});await img(b,'Ejerens billede').waitFor();
 ok('the member opens the link: loader, one selection, the wiki; then one request for the picture');
 await b.write('Aftale','Øver onsdag');await b.upload(wav,'Medlemmets lyd');assert.deepEqual(b.offered.at(-1),[folder]);const asked=b.offered.length;await b.upload(png,'Endnu en');assert.equal(b.offered.length,asked,'the folder is asked for once');await b.saved();
 ok('the member edits, uploads and autosaves in the shared wiki');
 // A file from the member's own Drive is not shared by adding it.
 const mine=lab.add({name:'Min node.png',mimeType:'image/png',data:Buffer.concat([fs.readFileSync(path.join(dir,png)),Buffer.from([3])]),by:member});
 b.next=[mine];await b.menu();await b.page.locator('.dock-media').getByRole('button',{name:'Tilføj fil fra Drev'}).click();
 await b.badge.waitFor();await b.page.getByText('Filen er ikke delt med alle, der har wikien.').waitFor();assert((await b.page.getByRole('link',{name:/Åbn den på Drev/}).getAttribute('href')).includes(mine));
 await b.menu();await b.page.getByText('1 fil er ikke delt med de andre').waitFor();await b.page.getByText('Filer i wikiens mappe er delt med de andre').waitFor();await b.page.getByText('Læg den i mappen “Bandmappe”').first().waitFor();if(shots)await b.page.screenshot({path:path.join(shots,'ikke-delt.png')});await b.closeMenu();
 lab.change(mine,{permissions:['user',owner],shared:true});await b.page.evaluate(()=>window.dispatchEvent(new Event('focus')));await b.badge.waitFor({state:'detached'});await b.page.getByText('Filen er ikke delt med alle').first().waitFor({state:'detached'});await b.saved();
 ok('the person who adds an unshared file is told, until it is shared on Drive');
 // The owner still has the older version open.
 await a.write('Andet','x');await a.page.waitForFunction(()=>tiddlyDockState().blocked,null,{timeout:60000});assert(lab.data('Bandwiki.html').includes('Øver onsdag'));
 ok('saving from an older version is a conflict and overwrites nothing');
 await a.page.evaluate(()=>{window.onbeforeunload=null;});a.page.on('dialog',d=>d.accept());await a.visit();await a.ready();assert.equal(await a.text('Aftale'),'Øver onsdag');
 await a.badge.waitFor();assert.equal(await a.badge.textContent(),'3');await a.grant();await a.badge.waitFor({state:'detached'});
 await a.story(['Medlemmets lyd']);await a.page.locator('.forge-private-media audio').waitFor();
 ok('the owner is asked only for the member\'s file, and can play it');
 const before=b.offered.length;await b.visit('choose=1');const row=b.page.locator('#recentList a').first();await row.waitFor();assert.match(await row.textContent(),/Bandwiki/);assert((await row.getAttribute('href')).includes('fileId='+wiki));await b.visit();await b.ready();
 await b.menu();await b.page.getByText('Til Bandmappe · delt').waitFor();if(shots)await b.page.screenshot({path:path.join(shots,'menu-delt.png')});
 assert.equal(await b.badge.count(),0);assert.equal(b.offered.length,before);
 ok('later the wiki opens straight from TiddlyDock\'s opening page, without choosing anything');
 assert.deepEqual(errors,[]);await browser.close();server.close();console.log('PASS',done);
})().catch(async e=>{console.error(e.stack,errors);for(const c of global.sharedBrowser?.contexts()||[])for(const p of c.pages())console.error(await p.locator('.dock-notice,#phase,#pickerStatus').allTextContents().catch(String));process.exit(1);});
