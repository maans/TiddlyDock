// npm run build:release first. Forge's comments plugin from TiddlyDock's menu: two accounts and a reader, the real release in Chrome.
// node tests/media/comments-check.cjs <empty TiddlyWiki file> <Forge clone> [screenshots]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),https=require('node:https'),os=require('node:os'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),shots=process.argv[4],owner='anna@example.org',member='bo@example.org',host='n-local-0lu-script.googleusercontent.com',forge='forge.xn--mns-ula.dk';
const lab=require('./local-host.cjs')({file:root+'/build/release/App.js',owner}),P='$:/plugins/huwiki/collaboration',OFF='$:/config/Plugins/Disabled/'+P,NAME='$:/status/UserName';
let done=0,library='ok';const ok=t=>console.log('ok',++done,'-',t),errors=[],asked=[];
(async()=>{
 const date='20250101000000000',seedOf=extra=>Buffer.from(fs.readFileSync(process.argv[2],'utf8').replace(/(<script class="tiddlywiki-tiddler-store" type="application\/json">\[)/,(_,x)=>x+extra.map(t=>JSON.stringify(t).replace(/</g,'\\u003C')).join(',')+','));
 const da=JSON.parse(fs.readFileSync(path.join(process.argv[3],'languages/da-DK/plugin.json'),'utf8')),plugin=fs.readFileSync(path.join(process.argv[3],'plugins/collaboration/dist/plugin.json'),'utf8');
 const base=[da,{title:'$:/language',text:'$:/languages/da-DK'},{title:'$:/DefaultTiddlers',text:'Blues'},{title:'Blues',text:'En blues i G',created:date,modified:date}];
 // As in a wiki whose owner chose a name before it was shared: no mark on it.
 const wiki=lab.add({name:'Bandwiki.html',mimeType:'text/html',data:seedOf([...base,{title:NAME,text:'Anna A.'}]),shared:true});lab.picked([wiki],member);
 const old=lab.add({name:'English.html',mimeType:'text/html',data:seedOf([{title:'Note',text:'x'},{title:'$:/plugins/tiddlywiki/comments','plugin-type':'plugin',type:'application/json',version:'5.4.1',text:'{"tiddlers":{}}'}])});
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'comments-'));execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=localhost','-keyout',tmp+'/k','-out',tmp+'/c'],{stdio:'ignore'});
 const server=https.createServer({key:fs.readFileSync(tmp+'/k'),cert:fs.readFileSync(tmp+'/c')},(req,res)=>{
  if(req.headers.host==='apis.google.com'){res.setHeader('Content-Type','text/javascript');return res.end('');}
  if(req.headers.host===forge){
   asked.push(req.url);assert(!req.headers.cookie&&!req.headers.referer);
   if(library==='down'){res.writeHead(503,{'Access-Control-Allow-Origin':'*'});return res.end();}
   res.writeHead(200,{'Access-Control-Allow-Origin':'*','Content-Type':'application/json'});
   return res.end(library==='ok'?plugin:JSON.stringify(Object.assign(JSON.parse(plugin),library)));
  }
  // The page is opened again through script.google.com, as in the real app.
  if(req.headers.host==='script.google.com'){const u=new URL(req.url,'https://x');res.writeHead(302,{Location:'https://'+host+'/?as='+(u.searchParams.get('authuser')||owner)+'&fileId='+u.searchParams.get('fileId')});return res.end();}
  if(req.headers.host!==host||!req.url.startsWith('/?')){res.writeHead(404);return res.end();}
  const q=Object.fromEntries(new URL(req.url,'https://x').searchParams);lab.as(q.as);
  const html=lab.page(q);
  res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html);
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server','--host-resolver-rules=MAP * 127.0.0.1:'+server.address().port]});
 const stored=(name='Bandwiki.html')=>{const map={};for(const m of lab.data(name).toString().matchAll(/<script class="tiddlywiki-tiddler-store" type="application\/json">([\s\S]*?)<\/script>/g))for(const t of JSON.parse(m[1]))map[t.title]=t;return map;};
 const person=async(who,size={width:1200,height:850})=>{
  const context=await browser.newContext({viewport:size,ignoreHTTPSErrors:true}),self={dialogs:[],answer:true};
  await context.exposeFunction('localRpc',async(method,arg)=>{lab.as(who);try{return {value:lab.call(method,arg)};}catch(e){return {error:e.message};}});
  await context.addInitScript(()=>{
   const make=(ok,bad)=>new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>make(f,bad):k==='withFailureHandler'?f=>make(ok,f):arg=>{window.localRpc(k,arg).then(r=>r.error?bad&&bad(Error(r.error)):ok&&ok(r.value));}});
   window.google={script:{run:make(),host:{origin:location.origin}},picker:{}};window.gapi={load:(_,o)=>(o.callback||o)()};
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(who+': '+e.message));
  page.on('dialog',d=>{if(d.type()==='beforeunload'){errors.push(who+': left with unsaved changes');return d.accept();}self.dialogs.push(d.message());return self.answer?d.accept():d.dismiss();});
  const row=page.locator('#tiddlydock-comments > button'),choice=id=>page.locator('#tiddlydock-comments-choices [data-choice="'+id+'"]');
  const ready=()=>page.waitForFunction(()=>window.tiddlyDockState&&document.querySelector('#tiddlydock-presence-list')&&$tw.wiki.tiddlerExists('$:/temp/Forge/UserName'));
  Object.assign(self,{page,row,choice,ready,
   open:async(id=wiki)=>{await page.goto('https://'+host+'/?as='+who+'&fileId='+id);await ready();await page.waitForTimeout(400);},
   menu:async()=>{if(await page.locator('#tiddlydock-toolbar-content').isHidden())await page.locator('#tiddlydock-toolbar > button').click();},
   fold:async()=>{await self.menu();if(await row.getAttribute('aria-expanded')!=='true')await row.click();},
   again:async act=>{const p=page.waitForEvent('framenavigated',{timeout:15000});await act();await p;await ready();await page.waitForTimeout(400);},
   saved:async()=>{await page.waitForTimeout(200);await page.waitForFunction(()=>{const s=tiddlyDockState();return (s.status==='saved'||s.status==='idle')&&!s.pending&&!s.busy;},null,{timeout:20000});},
   name:()=>page.evaluate(()=>$tw.wiki.getTiddlerText('$:/temp/Forge/UserName')),
   choose:async n=>{await page.evaluate(([t,n])=>$tw.wiki.addTiddler(new $tw.Tiddler($tw.wiki.getTiddler(t),{title:t,text:n})),[NAME,n]);await self.saved();},
   show:t=>page.evaluate(t=>$tw.wiki.addTiddler({title:'$:/StoryList',list:[t]}),t),
   write:async text=>{await page.keyboard.press('Escape');await page.locator('[data-tiddler-title="Blues"] .hu-comments-segment > .hu-comment-button button, [data-tiddler-title="Blues"] .hu-comment-button button').first().click();
    await page.locator('.hu-comment-compose textarea').first().fill(text);self.as=await page.locator('.hu-comment-writer').first().innerText().catch(()=>'');},
   send:async()=>{await page.locator('.hu-comment-compose button.tc-btn-primary').first().click();await self.saved();},
   fetch:async()=>{await page.evaluate(()=>window.dispatchEvent(new CustomEvent('forge:request-sync',{cancelable:true})));await page.waitForTimeout(500);},
   shot:n=>shots?page.screenshot({path:path.join(shots,n+'.png')}):null});
  return self;
 };
 const a=await person(owner),b=await person(member);await a.open();await b.open();
 const comments=()=>Object.values(stored()).filter(t=>t.role==='comment');
 // ---- Install ----
 await a.menu();assert.equal(await a.row.innerText(),'Kommentarer\nFøj til denne wiki');assert.equal(await a.row.getAttribute('aria-expanded'),null);await a.shot('k1-menu');
 a.answer=false;await a.row.click();assert.equal(asked.length,0);assert.match(a.dialogs.pop(),/gælder for alle/);a.answer=true;ok('one row; nothing is fetched until the user says yes');
 library='down';await a.row.click();await a.page.getByText('Kunne ikke hentes fra Forge. Prøv igen.').waitFor();
 library={'core-version':'>=9.0.0'};await a.row.click();await a.page.getByText('Kræver TiddlyWiki 9.0.0 eller nyere').waitFor();
 library={title:'$:/plugins/someone/else'};await a.row.click();await a.page.getByText('Kunne ikke hentes fra Forge. Prøv igen.').waitFor();
 assert(!stored()[P]);assert.equal((await a.page.evaluate(()=>tiddlyDockState())).pending,false);library='ok';ok('no connection, a too old TiddlyWiki or a wrong file changes nothing');
 await a.again(()=>a.row.click());assert.equal(stored()[P].version,JSON.parse(plugin).version);await a.menu();assert.equal((await a.row.innerText()).trim(),'Kommentarer');
 await a.page.locator('.hu-comment-button').first().waitFor({state:'attached'});ok('installed, saved and reloaded in one go; comments work at once');
 await a.fold();await a.shot('k2-valg');assert.equal(await a.page.locator('#tiddlydock-comments-choices button').count(),3);
 // ---- Who writes ----
 assert.equal(await a.name(),'Anna A.');await a.write('Skal vi tage den i G?');assert.equal(a.as,'Skriver som Anna A.');await a.shot('k3-skriv');await a.send();
 assert.deepEqual(comments().map(t=>[t.creator,t.modifier,t.list,t.text]),[['Anna A.','Anna A.','Blues','Skal vi tage den i G?']]);ok('a name the owner chose in TiddlyWiki signs the message');
 await b.open();assert.equal(await b.name(),'');await b.write('Ja, G er fint');assert.equal(b.as,'');
 await b.page.locator('.hu-comment-name').first().fill('Bo B');await b.send();
 assert.deepEqual(comments().map(t=>t.creator).sort(),['Anna A.','Bo B']);assert.equal(await b.name(),'Bo B');ok('the other one is not signed with the owner\'s name; without a name there is a field for it');
 await a.fetch();await a.page.locator('.hu-comments').getByText('Ja, G er fint').first().waitFor();assert.equal(await a.name(),'Anna A.');await a.write('Aftalt');assert.equal(a.as,'Skriver som Anna A.');await a.send();
 assert.equal(comments().filter(t=>t.creator==='Anna A.').length,2);await a.open();assert.equal(await a.name(),'Anna A.');ok('messages come through the existing fetch and merge, and each keeps the chosen name, also after reload');
 await a.choose('');await a.page.waitForTimeout(300);assert.equal(await a.name(),'Anna Andersen');await a.write('Uden valgt navn');await a.send();
 assert(comments().some(t=>t.creator==='Anna Andersen'));ok('without a chosen name the name of the account is used');
 assert.doesNotMatch(JSON.stringify(Object.values(stored()).filter(t=>!t['plugin-type'])),/@example/);ok('no email address in the wiki');
 // Both choose at the same time.
 await b.fetch();await Promise.all([a.choose('Anna'),b.choose('Bo')]);await a.fetch();await b.fetch();
 assert.equal(await a.name(),'Anna');assert.equal(await b.name(),'Bo');assert(!Object.keys(stored()).some(t=>t.startsWith(NAME+' ')));ok('two names chosen at once give no conflict');
 // ---- New messages, also in a closed tiddler ----
 const notice=x=>x.page.locator('.forge-comment-notice'),opened=x=>x.page.evaluate(()=>$tw.wiki.getTiddlerList('$:/StoryList'));
 const c=await person('dora@example.org',{width:1200,height:600});lab.picked([wiki],'dora@example.org');await c.page.goto('https://'+host+'/?as=dora@example.org&fileId='+wiki);await c.ready();
 await c.show('Anden');await notice(c).getByText('4 nye beskeder').waitFor();await c.shot('k8-foerste-gang');ok('somebody new to the wiki is told about the messages, though the tiddler is closed');
 await notice(c).getByText('Ja, G er fint').click();assert.deepEqual((await opened(c)).includes('Blues'),true);assert(!(await opened(c)).some(t=>t.startsWith('Besked-')));
 await c.page.locator('.hu-comment-found').waitFor();await c.page.getByText('Ja, G er fint').last().waitFor();await c.shot('k9-aabnet');ok('a message opens the tiddler it was written to, at the message');
 assert(await notice(c).isHidden());await c.page.reload();await c.ready();await c.show('Anden');await notice(c).getByRole('button',{name:'Markér alle som læst'}).click();await notice(c).waitFor({state:'hidden'});
 await c.page.reload();await c.ready();await c.page.waitForTimeout(400);assert(await notice(c).isHidden());ok('what has been read is remembered');
 // From the one who writes to the one who has the tiddler closed: told before anything is fetched.
 await c.show('Anden');await b.write('Husk capo');await b.send();const stored0=lab.stats.wikiSaves;
 await c.page.evaluate(()=>{const now=Date.now;Date.now=()=>now()+40000;document.dispatchEvent(new Event('visibilitychange'));Date.now=now;});
 await c.page.locator('#tiddlydock-presence').getByText('Bo har skrevet en besked til »Blues«.').waitFor();await c.shot('k10-ny-besked');
 await c.page.locator('#tiddlydock-presence').getByRole('button',{name:'Vis'}).click();await c.page.locator('.hu-comment-found').getByText('Husk capo').waitFor();assert((await opened(c)).includes('Blues'));assert(!(await opened(c)).some(t=>t.startsWith('Besked-')));
 assert.equal(lab.stats.wikiSaves,stored0);await c.page.waitForTimeout(300);assert.doesNotMatch(await c.page.locator('#tiddlydock-presence').innerText(),/Besked-|Hentede|skrevet en besked/);ok('TiddlyDock says who wrote and where; one tap fetches it and opens the tiddler');
 // The list in the sidebar, and any other link to a message.
 await c.show('Anden');await c.page.locator('button[data-tab-title="'+P+'/sidebar"]').click();await c.page.locator('.tc-sidebar-lists .tc-menu-list-subitem a').first().click();await c.page.waitForTimeout(500);
 assert((await opened(c)).includes('Blues'));assert(!(await opened(c)).some(t=>t.startsWith('Besked-')));
 await b.page.waitForTimeout(200);assert(await notice(b).isHidden()||!(await notice(b).innerText()).includes('Husk capo'));ok('links in the sidebar lead there too; one is not told about one\'s own message');
 // ---- Hidden for one ----
 const saves=lab.stats.wikiSaves;await a.fold();await a.choice('hide').click();assert.match(await a.row.innerText(),/Skjult for dig/);
 assert.equal(await a.page.locator('.hu-comment:visible,.hu-comments:visible,.hu-comment-button:visible').count(),0);assert.equal(await a.page.locator('button[data-tab-title="'+P+'/sidebar"]:visible').count(),0);await a.shot('k4-skjult');
 await a.open();assert.equal(await a.page.locator('.hu-comments:visible').count(),0);assert(await b.page.locator('.hu-comments:visible').count()>0);
 assert.equal(lab.stats.wikiSaves,saves);await a.fold();await a.choice('hide').click();assert(await a.page.locator('.hu-comments:visible').count()>0);ok('hidden for one person only, remembered, and nothing saved');
 // ---- Reader ----
 const r=await person('cy@example.org');lab.picked([wiki],'cy@example.org');lab.change(wiki,{readers:['cy@example.org']});await r.open();await r.menu();assert.equal(await r.row.innerText(),'Skjul kommentarer\nKun for dig');await r.shot('k5-laeser');await r.row.click();
 assert.equal(await r.page.locator('.hu-comments:visible').count(),0);assert.equal(await r.page.locator('#tiddlydock-comments-choices button').count(),0);ok('a reader can hide comments and nothing else');
 // ---- Off, on, out and in again ----
 const n=comments().length;await a.fold();await a.again(()=>a.choice('switch').click());
 assert.equal(stored()[OFF].text,'yes');assert.equal(comments().length,n);assert.equal(await a.page.locator('.hu-comments').count(),0);await a.fold();assert.match(await a.row.innerText(),/Deaktiveret for alle/);assert.equal(await a.page.locator('#tiddlydock-comments-choices button').count(),2);await a.shot('k6-fra');
 await a.again(()=>a.choice('switch').click());assert(!stored()[OFF]);assert(await a.page.locator('.hu-comments:visible').count()>0);ok('disabled and enabled for everyone; the messages stay');
 await a.fold();await a.again(()=>a.choice('remove').click());assert(!stored()[P]&&!stored()[OFF]);assert.equal(comments().length,n);
 await a.menu();await a.again(()=>a.row.click());assert(stored()[P]);await a.page.locator('.hu-comments').getByText('Ja, G er fint').first().waitFor();ok('uninstalled and installed again: all threads are back');
 // ---- Somebody else has the wiki open meanwhile ----
 await b.fetch();assert.equal((await b.page.evaluate(()=>tiddlyDockState())).blocked,false);
 // ---- English, and another comments plugin ----
 await a.open(old);await a.menu();assert.equal(await a.row.innerText(),'Comments\nAdd to this wiki');await a.row.click();await a.page.getByText('This wiki already has another comments plugin').waitFor();assert(!stored('English.html')[P]);ok('English wiki, English menu; not beside another comments plugin');
 const m=await person(owner,{width:390,height:780});await m.open();await m.fold();await m.shot('k7-mobil');
 const box=await m.page.locator('#tiddlydock-toolbar-content').boundingBox();assert(box.x>=0&&box.x+box.width<=390);ok('fits a phone');
 assert.deepEqual(errors,[]);await browser.close();server.close();console.log('all',done,'passed');
})().catch(e=>{console.error(e,errors);process.exit(1);});
