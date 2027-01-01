// npm run build:release first. Two accounts editing one wiki, the real release in Chrome.
// node tests/media/together-check.cjs <empty TiddlyWiki file> [screenshots]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),https=require('node:https'),os=require('node:os'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),shots=process.argv[3],owner='anna@example.org',member='bo@example.org',host='n-local-0lu-script.googleusercontent.com';
const lab=require('./local-host.cjs')({file:root+'/build/release/App.js',owner});
let done=0;const ok=t=>console.log('ok',++done,'-',t),errors=[];
(async()=>{
 const seed=fs.readFileSync(process.argv[2],'utf8').replace(/(<script class="tiddlywiki-tiddler-store" type="application\/json">\[)/,(_,x)=>x+JSON.stringify({title:'$:/language',text:'$:/languages/da-DK'})+','+JSON.stringify({title:'Blues',text:'E A B'})+',');
 const wiki=lab.add({name:'Bandwiki.html',mimeType:'text/html',data:Buffer.from(seed),shared:true});lab.picked([wiki],member);
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'together-'));execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=localhost','-keyout',tmp+'/k','-out',tmp+'/c'],{stdio:'ignore'});
 const server=https.createServer({key:fs.readFileSync(tmp+'/k'),cert:fs.readFileSync(tmp+'/c')},(req,res)=>{
  if(req.headers.host==='apis.google.com'){res.setHeader('Content-Type','text/javascript');return res.end('');}
  if(req.headers.host!==host||!req.url.startsWith('/?')){res.writeHead(404);return res.end();}
  const q=Object.fromEntries(new URL(req.url,'https://x').searchParams);lab.as(q.as);delete q.as;res.setHeader('Content-Type','text/html; charset=utf-8');res.end(lab.page(q));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server','--host-resolver-rules=MAP * 127.0.0.1:'+server.address().port]});
 const person=async(who,size={width:1200,height:850},show=true)=>{
  const context=await browser.newContext({viewport:size,ignoreHTTPSErrors:true});
  await context.exposeFunction('localRpc',(method,arg)=>{lab.as(who);try{return {value:lab.call(method,arg)};}catch(e){return {error:e.message};}});
  await context.addInitScript(()=>{
   // The older way, for when versions cannot be merged (an encrypted wiki, an old browser).
   Object.defineProperty(window,'DOMParser',{value:undefined});
   const make=(ok,bad)=>new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>make(f,bad):k==='withFailureHandler'?f=>make(ok,f):arg=>{window.localRpc(k,arg).then(r=>r.error?bad&&bad(Error(r.error)):ok&&ok(r.value));}});
   window.google={script:{run:make(),host:{origin:location.origin}},picker:{}};window.gapi={load:(_,o)=>(o.callback||o)()};
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(e.message));
  const open=async()=>{await page.goto('https://'+host+'/?as='+who+'&fileId='+wiki);await page.waitForSelector('#tiddlydock-presence-list',{state:'attached'});};
  await open();
  if(show)await page.evaluate(()=>{const box=document.querySelector('#tiddlydock-presence-list input');if(!box.checked)box.click();});
  return {page,open,box:page.locator('#tiddlydock-presence'),count:page.locator('#tiddlydock-presence-count'),
   // The user comes back to the tab: the page asks at once instead of at the next round.
   back:()=>page.evaluate(()=>{const now=Date.now;window.localSkip=(window.localSkip||0)+40000;Date.now=()=>now()+window.localSkip;document.dispatchEvent(new Event('visibilitychange'));Date.now=now;}),
   draft:()=>page.evaluate(()=>$tw.wiki.addTiddler({title:"Draft of 'Blues'",'draft.of':'Blues','draft.title':'Blues',text:'E A'})),
   finish:text=>page.evaluate(text=>{$tw.wiki.deleteTiddler("Draft of 'Blues'");$tw.wiki.addTiddler({title:'Blues',text});},text),
   saved:()=>page.waitForFunction(()=>{const s=tiddlyDockState();return s.status==='saved'&&!s.pending&&!s.busy;}),
   shot:name=>shots?page.screenshot({path:path.join(shots,name+'.png')}):null};
 };
 const a=await person(owner,undefined,false);assert.equal(await a.page.locator('#tiddlydock-presence-list input').isChecked(),true);await a.page.waitForTimeout(300);assert.equal(await a.box.count(),0);assert.equal(await a.count.isVisible(),false);
 ok('alone: nothing is shown');
 await a.draft();const b=await person(member);
 await b.box.getByText('Anna Andersen redigerer »Blues« lige nu.').waitFor();assert.equal(await b.box.locator('a').getAttribute('href'),'https://mail.google.com/mail/u/?authuser=bo%40example.org&view=cm&fs=1&to=anna%40example.org');await b.shot('1-redigerer');
 await b.page.locator('#tiddlydock-toolbar button[aria-controls]').click();assert.equal(await b.page.locator('#tiddlydock-presence-list a').getAttribute('href'),'https://mail.google.com/mail/u/?authuser=bo%40example.org&view=cm&fs=1&to=anna%40example.org');assert.equal(await b.page.locator('#tiddlydock-overview').innerText(),'Overblik\nDine wikier i TiddlyDock');await b.shot('2-menu');
 ok('the second person sees at once who is editing what, with an address');
 await b.box.getByRole('button',{name:'Jeg læser bare'}).click();assert.equal(await b.box.isVisible(),false);
 await a.back();await a.page.waitForFunction(()=>document.getElementById('tiddlydock-presence-count').textContent==='1');assert.equal(await a.box.count(),0);
 ok('a reader is a number on the button, not a notice');
 await a.finish('E A H');await a.saved();assert(lab.data('Bandwiki.html').includes('E A H'));
 await b.back();await b.box.getByText('Anna Andersen har gemt en nyere udgave af wikien. Genindlæs siden, før du redigerer.').waitFor();assert.equal(await b.box.getByRole('link',{name:'Anna Andersen'}).getAttribute('href'),'https://mail.google.com/mail/u/?authuser=bo%40example.org&view=cm&fs=1&to=anna%40example.org');await b.shot('3-nyere');
 ok('a newer version is told before any refused save');
 await b.box.getByRole('button',{name:'Luk'}).click();await b.draft();await b.box.getByText('nyere udgave').waitFor();
 ok('a closed notice returns when editing starts');
 const before=lab.data('Bandwiki.html');await b.finish('Bo retter');
 await b.page.waitForFunction(()=>tiddlyDockState().blocked);assert.equal(Buffer.compare(before,lab.data('Bandwiki.html')),0);
 await b.box.getByText('kan ikke gemmes oven i den').waitFor();await b.shot('4-konflikt');
 const [s,n]=await Promise.all([b.page.locator('#tiddlydock-save-status').boundingBox(),b.box.boundingBox()]);assert(n.y+n.height<=s.y,'notice covers the save status');
 ok('a late save is still refused, nothing is overwritten, and the notice says what to do');
 b.page.on('dialog',d=>d.accept());await b.open();await b.page.waitForFunction(()=>$tw.wiki.getTiddlerText('Blues')==='E A H');
 await b.page.evaluate(()=>$tw.wiki.addTiddler({title:'Fra Bo',text:'hej'}));await b.saved();
 await b.page.waitForTimeout(300);assert.equal(await b.box.isVisible().catch(()=>false)&&/nyere/.test(await b.box.textContent()),false);
 const html=lab.data('Bandwiki.html').toString();assert(html.includes('Fra Bo')&&html.includes('E A H'));
 assert(!html.includes('tiddlydock-presence')&&!html.includes('@example.org'));
 assert.equal(await b.page.evaluate(()=>/Dig selv/.test(document.getElementById('tiddlydock-presence-list').textContent)),false);
 ok('after reloading both changes are in the file; no warning about own saves, no presence or address in the wiki');
 await b.page.locator('#tiddlydock-toolbar button[aria-controls]').click();await b.page.locator('#tiddlydock-presence-list input').uncheck();
 await a.back();await a.box.getByText('Der er gemt en nyere udgave af wikien på Drev.').waitFor();
 assert.equal((await a.page.locator('#tiddlydock-presence-list').textContent()).includes('bo@example.org'),false);
 await b.open();assert.equal(await b.page.locator('#tiddlydock-presence-list input').isChecked(),false);
 ok('hiding the address works and is remembered');
 // A full house: 30 people and many own tabs must not fill the screen.
 lab.picked([wiki],'dora@example.org');const full=await person('dora@example.org');
 await full.page.evaluate(()=>{const make=google.script.run;google.script.run=new Proxy(make,{get:(t,k)=>k!=='withSuccessHandler'?t[k]:ok=>({withFailureHandler:()=>({dockPresence:()=>ok({others:[
  ...Array.from({length:3},(_,i)=>({who:i,name:'e'+i+'@example.org',person:'Redaktør med et meget langt navn nummer '+i,canEdit:true,editing:true,title:'En tiddler med en lang titel'})),
  ...Array.from({length:20},(_,i)=>({who:10+i,name:'p'+i+'@example.org',person:'Person '+i,canEdit:true})),...Array.from({length:7},(_,i)=>({who:40+i,name:''})),
  {who:10,name:'p0@example.org',person:'Person 0',canEdit:true},{who:60,self:true,canEdit:true},{who:60,self:true,canEdit:true}]})})})});});
 await full.back();await full.page.waitForFunction(()=>document.getElementById('tiddlydock-presence-count').textContent==='32');
 await full.page.locator('#tiddlydock-toolbar button[aria-controls]').click();
 const list=full.page.locator('#tiddlydock-presence-list'),words=await list.textContent();assert((await list.boundingBox()).height<220);
 assert.equal(words.split('Person 0').length,2);assert.equal(await full.count.getAttribute('title'),'Andre personer: 30 · Dine andre faner: 2');assert(words.includes('7 læsere')&&words.includes('Dig selv · 2 andre faner eller enheder'));
 assert(await full.page.locator('#tiddlydock-overview').isVisible());await full.shot('7-mange');await full.page.close();
 ok('thirty people take six lines, one person with two tabs counts once, and own tabs are added to the number');
 const p=await person(member,{width:390,height:780},false);await p.draft();await p.shot('5-telefon');
 await a.page.evaluate(()=>$tw.wiki.addTiddler({title:'$:/language',text:'$:/languages/en-GB'}));await a.box.getByText('newer version').waitFor();await a.shot('6-english');
 ok('English follows the wiki language');
 assert.deepEqual(errors,[]);console.log('1..'+done);await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1);});
