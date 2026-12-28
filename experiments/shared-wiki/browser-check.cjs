// LAB_USERS built for owner@example.org and member@example.org.
// node experiments/shared-wiki/browser-check.cjs <dir with .png .wav> [screenshots]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),https=require('node:https'),os=require('node:os'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),dir=process.argv[2],shots=process.argv[3],owner='owner@example.org',member='member@example.org';
const lab=require('../media-lab/local-host.cjs')({file:root+'/build/shared-wiki/Lab.js',owner}),names=fs.readdirSync(dir),png=names.find(n=>n.endsWith('.png')),wav=names.find(n=>n.endsWith('.wav'));
let done=0;const ok=t=>console.log('ok',++done,'-',t),errors=[];
(async()=>{
 lab.as('stranger@example.org');for(const f of ['sharedOpen','sharedSetup','dockPickerConfig'])assert.throws(()=>lab.call(f),/ikke med i testen/);assert(!lab.page().includes('<script>'));
 lab.as(member);assert.throws(()=>lab.call('sharedSetup'),/Kun ejeren/);ok('strangers are refused; the member cannot create the wiki');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'shared-'));execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=localhost','-keyout',tmp+'/k','-out',tmp+'/c'],{stdio:'ignore'});
 const host='n-local-0lu-script.googleusercontent.com';
 const server=https.createServer({key:fs.readFileSync(tmp+'/k'),cert:fs.readFileSync(tmp+'/c')},(req,res)=>{
  if(req.headers.host==='www.googleapis.com')return lab.browser(req,res);
  if(req.headers.host!==host||!req.url.startsWith('/?')){res.writeHead(404);return res.end();}
  lab.as(new URL(req.url,'https://x').searchParams.get('as'));res.setHeader('Content-Type','text/html; charset=utf-8');res.end(lab.page());
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server','--host-resolver-rules=MAP * 127.0.0.1:'+server.address().port]});
 const person=async who=>{
  const context=await browser.newContext({viewport:{width:1200,height:850},ignoreHTTPSErrors:true}),offered=[];
  await context.exposeFunction('localRpc',(method,arg)=>{lab.as(who);try{return {value:lab.call(method,arg)};}catch(e){return {error:e.message};}});
  await context.exposeFunction('localChoose',ids=>{ids=ids||[lab.folder()];offered.push(ids);lab.picked(ids,who);return ids;});
  await context.addInitScript(()=>{
   const make=(ok,bad)=>new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>make(f,bad):k==='withFailureHandler'?f=>make(ok,f):arg=>{window.localRpc(k,arg).then(r=>r.error?bad&&bad(Error(r.error)):ok&&ok(r.value));}});
   class View{constructor(){return new Proxy(this,{get:(t,k,p)=>k==='ids'?t.ids:k==='setFileIds'?x=>{t.ids=x.split(',');return p;}:()=>p});}}
   class Builder{constructor(){return new Proxy(this,{get:(t,k,p)=>k==='addView'?v=>{t.ids=v.ids;return p;}:k==='setCallback'?f=>{t.f=f;return p;}:k==='build'?()=>({setVisible:()=>window.localChoose(t.ids).then(l=>t.f({action:'picked',docs:l.map(id=>({id}))}))}):()=>p});}}
   window.google={script:{run:make(),host:{origin:location.origin}},picker:{DocsView:View,PickerBuilder:Builder,ViewId:{},DocsViewMode:{},Action:{PICKED:'picked',CANCEL:'cancel'},Response:{DOCUMENTS:'docs'},Document:{ID:'id',NAME:'name'},Feature:{}}};
   window.gapi={load:(_,o)=>(o.callback||o)()};
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(who+': '+e.message));
  const visit=()=>page.goto('https://'+host+'/?as='+who);
  return {page,offered,visit,go:n=>page.getByRole('button',{name:n}).click(),ready:()=>page.locator('#media-lab').waitFor(),
   text:t=>page.evaluate(t=>$tw.wiki.getTiddlerText(t),t),write:(title,text)=>page.evaluate(([title,text])=>$tw.wiki.addTiddler({title,text}),[title,text]),
   saved:()=>page.waitForFunction(()=>{const s=tiddlyDockState();return s.status==='saved'&&!s.pending&&!s.busy;},null,{timeout:60000}),
   story:l=>page.evaluate(l=>$tw.wiki.addTiddler({title:'$:/StoryList',list:l}),l),
   async upload(name,title){await page.getByRole('button',{name:'Vælg testmappe'}).click();await page.getByText('Den er delt: Alle').waitFor();await page.locator('#media-lab input[type=file]').setInputFiles(path.join(dir,name));await page.getByLabel('Ny titel').fill(title);await page.getByRole('button',{name:'Upload og tilføj'}).click();await page.getByRole('button',{name:'Vis '+title}).waitFor({timeout:60000});}};
 };
 const a=await person(owner),b=await person(member),img=(p,t)=>p.page.locator('.tc-tiddler-frame[data-tiddler-title="'+t+'"] .forge-private-media img');
 await b.visit();await b.page.getByText('ikke oprettet wikien endnu').waitFor();
 await a.visit();await a.go('Opret testwikien');await a.page.getByText('Åbn mappen på Drev').waitFor();
 const ids=lab.files();for(const f of ids)f.shared=true; // the owner shares the folder by hand
 await a.go('Åbn wikien');await a.ready();await a.upload(png,'Ejerens billede');await a.write('Aftale','Øver tirsdag');await a.saved();
 await a.story(['Ejerens billede']);await img(a,'Ejerens billede').waitFor();
 ok('the owner uploads to the shared folder, is told that it is shared, and can still see the file');
 await b.visit();await b.go('Åbn wikien');await b.page.getByText('Første gang skal du vælge wikien').waitFor();if(shots)await b.page.screenshot({path:path.join(shots,'delt-start.png')});
 await b.go('Vælg wikien i Google Drev');await b.ready();assert.equal(await b.text('Aftale'),'Øver tirsdag');
 const bar=b.page.locator('.forge-media-access');await bar.getByText('Du mangler adgang til 1 fil').waitFor();await b.story(['Ejerens billede']);await b.page.getByText('kunne ikke læses').waitFor();
 await b.go('Giv adgang');await bar.waitFor({state:'detached'});await img(b,'Ejerens billede').waitFor();
 ok('the member selects the wiki once, gets one request, and then sees the picture');
 await b.write('Aftale','Øver onsdag');await b.upload(wav,'Medlemmets lyd');await b.saved();
 ok('the member edits, uploads and autosaves in the shared wiki');
 // The owner still has the older version open.
 await a.write('Andet','x');await a.page.waitForFunction(()=>tiddlyDockState().blocked,null,{timeout:60000});assert(lab.data('Delt testwiki.html').includes('Øver onsdag'));
 ok('saving from an older version is a conflict and overwrites nothing');
 await a.page.evaluate(()=>{window.onbeforeunload=null;});a.page.on('dialog',d=>d.accept());await a.visit();await a.go('Åbn wikien');await a.ready();assert.equal(await a.text('Aftale'),'Øver onsdag');
 const abar=a.page.locator('.forge-media-access');await abar.getByText('Medlemmets lyd').waitFor();await a.go('Giv adgang');await abar.waitFor({state:'detached'});
 await a.story(['Medlemmets lyd']);await a.page.locator('.forge-private-media audio').waitFor();
 ok('the owner is asked only for the member\'s file, and can play it');
 await b.page.reload();await b.go('Åbn wikien');await b.ready();await b.page.waitForTimeout(500);assert.equal(await bar.count(),0);
 ok('access is remembered');
 assert.deepEqual(errors,[]);await browser.close();server.close();console.log('PASS',done);
})().catch(e=>{console.error(e.stack,errors);process.exit(1);});
