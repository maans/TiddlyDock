// npm run build:release first. Two accounts editing one wiki at the same time, the real release in Chrome.
// node tests/media/merge-check.cjs <empty TiddlyWiki file> [screenshots]
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),https=require('node:https'),os=require('node:os'),{execFileSync}=require('node:child_process'),{chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),shots=process.argv[3],owner='anna@example.org',member='bo@example.org',host='n-local-0lu-script.googleusercontent.com';
const lab=require('./local-host.cjs')({file:root+'/build/release/App.js',owner});
let done=0;const ok=t=>console.log('ok',++done,'-',t),errors=[];
const started=Object.fromEntries(['Blues','Vals','Polka','Marked','Tags','Gammel','Brugt','Plugin'].map(x=>[x,'start '+x]));
(async()=>{
 const date='20250101000000000',plugin=(version,text)=>({title:'$:/plugins/test/p','plugin-type':'plugin',type:'application/json',version,text:JSON.stringify({tiddlers:{'$:/plugins/test/p/x':{title:'$:/plugins/test/p/x',text}}})});
 const extra=[{title:'$:/language',text:'$:/languages/da-DK'},plugin('1.0.0','et'),...Object.entries(started).map(([title,text])=>({title,text,tags:'musik',created:date,modified:date}))];
 const seed=fs.readFileSync(process.argv[2],'utf8').replace(/(<script class="tiddlywiki-tiddler-store" type="application\/json">\[)/,(_,x)=>x+extra.map(t=>JSON.stringify(t)).join(',')+',');
 const wiki=lab.add({name:'Bandwiki.html',mimeType:'text/html',data:Buffer.from(seed),shared:true});lab.picked([wiki],member);
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'merge-'));execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=localhost','-keyout',tmp+'/k','-out',tmp+'/c'],{stdio:'ignore'});
 const server=https.createServer({key:fs.readFileSync(tmp+'/k'),cert:fs.readFileSync(tmp+'/c')},(req,res)=>{
  if(req.headers.host==='apis.google.com'){res.setHeader('Content-Type','text/javascript');return res.end('');}
  if(req.headers.host!==host||!req.url.startsWith('/?')){res.writeHead(404);return res.end();}
  const q=Object.fromEntries(new URL(req.url,'https://x').searchParams);lab.as(q.as);delete q.as;res.setHeader('Content-Type','text/html; charset=utf-8');res.end(lab.page(q));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--no-proxy-server','--host-resolver-rules=MAP * 127.0.0.1:'+server.address().port]});
 const stored=()=>{const map={};for(const m of lab.data('Bandwiki.html').toString().matchAll(/<script class="tiddlywiki-tiddler-store" type="application\/json">([\s\S]*?)<\/script>/g))for(const t of JSON.parse(m[1]))map[t.title]=t;return map;};
 const fetches=()=>lab.stats.fetches||0;
 const person=async(who,size={width:1200,height:850})=>{
  const context=await browser.newContext({viewport:size,ignoreHTTPSErrors:true}),self={hold:null,asked:[]};
  await context.exposeFunction('localRpc',async(method,arg)=>{self.asked.push(method);if(self.hold&&method===self.hold.method)await self.hold.wait;lab.as(who);try{return {value:lab.call(method,arg)};}catch(e){return {error:e.message};}});
  await context.addInitScript(()=>{
   const make=(ok,bad)=>new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>make(f,bad):k==='withFailureHandler'?f=>make(ok,f):arg=>{window.localRpc(k,arg).then(r=>r.error?bad&&bad(Error(r.error)):ok&&ok(r.value));}});
   window.google={script:{run:make(),host:{origin:location.origin}},picker:{}};window.gapi={load:(_,o)=>(o.callback||o)()};
  });
  const page=await context.newPage();page.on('pageerror',e=>errors.push(who+': '+e.message));page.on('dialog',d=>{self.dialog=d.message();d.accept();});
  Object.assign(self,{page,box:page.locator('#tiddlydock-presence'),lock:page.locator('#tiddlydock-lock'),
   open:async()=>{await page.goto('https://'+host+'/?as='+who+'&fileId='+wiki);await page.waitForSelector('#tiddlydock-presence-list',{state:'attached'});await page.waitForTimeout(300);},
   back:()=>page.evaluate(()=>{const now=Date.now;window.localSkip=(window.localSkip||0)+40000;Date.now=()=>now()+window.localSkip;document.dispatchEvent(new Event('visibilitychange'));Date.now=now;}),
   set:(title,fields)=>page.evaluate(([title,fields])=>{const old=$tw.wiki.tiddlerExists(title)?$tw.wiki.getTiddler(title):{title};$tw.wiki.addTiddler(new $tw.Tiddler(old,fields,$tw.wiki.getModificationFields()));},[title,fields]),
   del:title=>page.evaluate(t=>$tw.wiki.deleteTiddler(t),title),text:title=>page.evaluate(t=>$tw.wiki.tiddlerExists(t)?$tw.wiki.getTiddlerText(t):null,title),
   show:title=>page.evaluate(t=>$tw.wiki.addTiddler({title:'$:/StoryList',list:[t]}),title),
   edit:async title=>{await self.show(title);await page.locator('[data-tiddler-title="'+title+'"] button.tc-btn-\\%24\\%3A\\%2Fcore\\%2Fui\\%2FButtons\\%2Fedit').first().click();await page.waitForFunction(t=>$tw.wiki.tiddlerExists("Draft of '"+t+"'"),title);},
   type:(title,text)=>page.evaluate(([t,text])=>{const d=$tw.wiki.getTiddler("Draft of '"+t+"'");$tw.wiki.addTiddler(new $tw.Tiddler(d,{text}));},[title,text]),
   tick:()=>page.locator('button.tc-btn-\\%24\\%3A\\%2Fcore\\%2Fui\\%2FButtons\\%2Fsave').first().click(),
   saved:async()=>{await page.waitForTimeout(150);await page.waitForFunction(()=>{const s=tiddlyDockState();return (s.status==='saved'||s.status==='idle')&&!s.pending&&!s.busy&&!s.blocked;},null,{timeout:40000});},
   state:()=>page.evaluate(()=>tiddlyDockState()),shot:n=>shots?page.screenshot({path:path.join(shots,n+'.png')}):null});
  await self.open();return self;
 };
 const a=await person(owner),b=await person(member);
 // ---- What ordinary work costs ----
 await a.page.waitForTimeout(500);let n=fetches();
 await a.set('Blues',{text:'Anna 1'});await a.saved();assert.equal(fetches()-n,2);
 for(let i=0;i<5;i++){await a.back();await b.back();await b.page.waitForTimeout(60);}
 assert.equal(fetches()-n,2);ok('an ordinary save still takes 2 calls, and asking who is here or what is new takes none');
 await b.box.getByText('Anna Andersen har gemt en nyere udgave af wikien.').waitFor();await b.shot('m1-nyere');
 // ---- Different tiddlers ----
 n=fetches();await b.set('Vals',{text:'Bo 1'});await b.saved();assert.equal(fetches()-n,3);
 assert.equal(stored().Blues.text,'Anna 1');assert.equal(stored().Vals.text,'Bo 1');assert.equal(await b.text('Blues'),'Anna 1');
 await b.box.getByText('Hentede 1 rettelse fra Anna Andersen.').waitFor();await b.shot('m2-hentet');ok('changes in different tiddlers end up in one file; that save takes 3 calls');
 // ---- Refused save: nobody knew about the other one ----
 await b.page.waitForTimeout(200);n=fetches();await a.set('Polka',{text:'Anna 2'});await a.del('Gammel');await a.set('Ny fra Anna',{text:'ny'});await a.saved();
 let s=stored();assert.equal(s.Vals.text,'Bo 1');assert(!s.Gammel&&s['Ny fra Anna']);assert.equal(await a.text('Vals'),'Bo 1');assert(fetches()-n<=4);
 await b.set('Marked',{text:'Bo 2'});await b.set('$:/config/bo',{text:'x'});await b.saved();s=stored();
 assert.equal(s.Polka.text,'Anna 2');assert.equal(s.Marked.text,'Bo 2');assert(!s.Gammel,'deletion came along');assert.equal(await b.text('Gammel'),null);assert.equal(await b.text('Ny fra Anna'),'ny');
 ok('added, changed and deleted tiddlers from the other side are all brought in');
 // ---- Delete against change, in both directions ----
 await a.box.getByRole('button',{name:'Hent ind'}).click({timeout:5000}).catch(async()=>{await a.back();await a.box.getByRole('button',{name:'Hent ind'}).click();});await a.page.waitForFunction(()=>$tw.wiki.getTiddlerText('Marked')==='Bo 2');
 const calm=(await a.state());assert.equal(calm.pending,false);ok('"Hent ind" updates the open wiki without a reload and without saving anything');
 await a.del('Brugt');await a.saved();await b.set('Brugt',{text:'Bo bruger den'});await b.saved();assert.equal(stored().Brugt.text,'Bo bruger den');
 await a.set('Brugt',{});await a.back();await a.page.waitForTimeout(200);
 await b.set('Vals',{text:'Bo 3'});await b.saved();await a.del('Vals');await a.saved();assert.equal(stored().Vals.text,'Bo 3');ok('a deleted tiddler that the other one changed is kept');
 // ---- Tags by one, text by the other ----
 await b.back();await b.page.waitForTimeout(200);await a.page.waitForTimeout(100);
 await a.set('Tags',{tags:['musik','øve']});await a.saved();await b.set('Tags',{text:'Bo skriver',tags:['musik','bo']});await b.saved();
 s=stored().Tags;assert.equal(s.text,'Bo skriver');assert.deepEqual(s.tags.split(' ').sort(),['bo','musik','øve']);ok('tags from one and text from the other are joined in the same tiddler');
 // ---- Both change the same text ----
 await a.set('Blues',{text:'Annas blues'});await a.saved();await b.set('Blues',{text:'Bos blues'});await b.saved();s=stored();
 assert.equal(s.Blues.text,'Annas blues');const copies=Object.keys(s).filter(t=>t.startsWith('Blues – bo '));assert.equal(copies.length,1);assert.equal(s[copies[0]].text,'Bos blues');
 await b.box.getByText('I har rettet den samme tiddler').or(b.box.getByText('Rettet af jer begge')).first().waitFor();await b.shot('m3-begge');
 await b.box.getByRole('button',{name:'Vis begge'}).click();await b.page.waitForFunction(()=>document.querySelectorAll('.tc-tiddler-frame[data-tiddler-title^="Blues"]').length===2);ok('both versions of the same tiddler are kept side by side');
 // ---- A newer plugin wins ----
 const p=(version,text)=>{const x=plugin(version,text);delete x.title;return x;};
 await a.open();await b.open();
 await a.set('$:/plugins/test/p',p('1.2.0','Anna'));await a.saved();await b.set('$:/plugins/test/p',p('1.1.0','Bo'));await b.saved();assert.equal(stored()['$:/plugins/test/p'].version,'1.2.0');
 assert(!Object.keys(stored()).some(t=>t.startsWith('$:/plugins/test/p –')));ok('of two plugin versions the newest is kept, and never two of the same plugin');
 // ---- The same tiddler open for editing ----
 await a.open();await b.open();n=fetches();await a.edit('Polka');await a.page.waitForTimeout(400);await b.edit('Polka');
 await b.lock.getByText('Anna Andersen er allerede ved at redigere »Polka«.').waitFor();await b.shot('m4-laas');assert.equal(await a.lock.count(),0);assert.equal(fetches()-n,0);
 await b.lock.getByRole('button',{name:'Luk min redigering'}).click();assert.equal(await b.lock.count(),0);assert.equal(await b.text("Draft of 'Polka'"),null);await b.page.locator('.tc-tiddler-frame[data-tiddler-title="Polka"]').first().waitFor();
 assert.equal((await b.state()).pending,false);ok('the second one is stopped before writing, the first one is not disturbed, and it takes no calls to Drive');
 await b.edit('Polka');await b.lock.getByRole('button',{name:'Redigér alligevel'}).click();await b.type('Polka','Bos polka');
 await a.type('Polka','Annas polka');await a.tick();await a.saved();
 // Bo fetches Anna's version while his draft is open, and finishes afterwards.
 await b.back();await b.page.waitForTimeout(300);await b.set('Andet',{text:'imens'});await b.saved();await b.box.getByText('Den anden har også rettet den tiddler, du er i gang med.').waitFor();
 assert.equal(await b.text('Polka'),'Annas polka');assert.equal(await b.text("Draft of 'Polka'"),'Bos polka');
 await b.tick();await b.page.waitForTimeout(1500);await b.saved();s=stored();assert.equal(s.Polka.text,'Annas polka');const own=Object.keys(s).filter(t=>t.startsWith('Polka – bo '));assert.equal(own.length,1);assert.equal(s[own[0]].text,'Bos polka');
 ok('a draft finished on top of a version that came in meanwhile does not hide it');
 // ---- Typing and saving while the newest version is on its way ----
 await a.open();await b.open();await b.set('Vals',{text:'Bo 5'});await b.saved();
 let release;a.hold={method:'dockReadLatest',wait:new Promise(r=>{release=r;})};await a.set('Marked',{text:'Anna under hentning 1'});await a.page.waitForFunction(()=>tiddlyDockState().status==='merging');await a.shot('m5-henter');
 await a.set('Marked',{text:'Anna under hentning 2'});await a.set('Endnu en',{text:'x'});release();a.hold=null;await a.saved();s=stored();
 assert.equal(s.Marked.text,'Anna under hentning 2');assert.equal(s['Endnu en'].text,'x');assert.equal(s.Vals.text,'Bo 5');ok('what is typed while fetching is not lost');
 // ---- Many saves from both sides at once ----
 await a.open();await b.open();n=fetches();
 for(let i=0;i<8;i++){await Promise.all([a.set('A'+i,{text:'a'+i}),b.set('B'+i,{text:'b'+i})]);await a.page.waitForTimeout(700);}
 await a.page.waitForTimeout(2500);await Promise.all([a.saved(),b.saved()]);s=stored();for(let i=0;i<8;i++)assert(s['A'+i]&&s['B'+i],'both '+i);
 console.log('   16 changes from two people:',fetches()-n,'calls');assert(fetches()-n<70);ok('two people saving again and again lose nothing');
 // ---- Backup ----
 await a.open();lab.failSaves(50);await b.page.waitForTimeout(100);
 await a.page.evaluate(()=>{const real=window.setTimeout;window.setTimeout=(f,ms,...x)=>real(f,ms>=10000&&ms<=60000?150:ms,...x);});
 await a.set('Vals',{text:'Anna, aldrig gemt'});await a.del('Marked');for(let i=0;i<100&&!lab.files().some(f=>f.mimeType==='application/json'&&!f.trashed);i++)await a.page.waitForTimeout(100);
 const file=lab.files().find(f=>f.mimeType==='application/json');assert(file);assert.equal(file.by,owner);assert.equal(file.parents[0],'LocalRoot0000');const data=JSON.parse(file.data);
 assert.deepEqual(data.tiddlers.map(t=>t.title),['Vals']);assert.deepEqual(data.deleted,['Marked']);ok('after three failed saves only the unsaved changes are written to a small file in My Drive ('+file.data.length+' bytes)');
 // Another device: nothing in the browser's own storage, only the file on Drive.
 await a.page.evaluate(()=>{window.addEventListener('pagehide',()=>localStorage.clear());});await a.open();lab.failSaves(0);
 await a.box.getByText('2 rettelser fra').waitFor();await a.shot('m6-backup');n=fetches();await a.box.getByRole('button',{name:'Se og hent ind'}).click();await a.page.locator('.tc-tiddler-frame[data-tiddler-title="$:/Import"]').waitFor();await a.shot('m7-import');
 await a.box.getByText('Du havde også slettet disse').waitFor();assert((await a.box.textContent()).includes('Marked'));assert.equal((await a.state()).pending,false);
 await a.box.getByRole('button',{name:'Luk'}).click();await a.page.locator('.tc-tiddler-frame[data-tiddler-title="$:/Import"] .tc-tiddler-body button').filter({hasText:/Import/i}).first().click();
 await a.saved();assert.equal(stored().Vals.text,'Anna, aldrig gemt');assert(file.trashed);await a.open();assert.equal(await a.box.isVisible().catch(()=>false)&&/kom ikke med/.test(await a.box.textContent()),false);ok('it is offered next time through the ordinary import, and is gone afterwards');
 // Closing the page before the save: kept in the browser, without any call.
 await a.page.evaluate(()=>{$tw.wiki.addTiddler({title:'Lige før luk',text:'sidste ord'});});await a.open();await a.box.getByText('1 rettelse fra').waitFor();
 await a.box.getByRole('button',{name:'Se og hent ind'}).click();await a.page.locator('.tc-tiddler-frame[data-tiddler-title="$:/Import"] .tc-tiddler-body button').filter({hasText:/Import/i}).first().click();await a.saved();
 assert.equal(stored()['Lige før luk'].text,'sidste ord');ok('an edit made right before the page closes is offered next time');
 // ---- Not something to merge ----
 await a.open();await b.open();const before=lab.data('Bandwiki.html');
 const other=fs.readFileSync(process.argv[2],'utf8').replace(/"version":"5\.4\.1"/,'"version":"5.5.0"');lab.restore('Bandwiki.html',Buffer.from(other));
 await a.set('Blues',{text:'må ikke forsvinde'});await a.page.waitForFunction(()=>tiddlyDockState().blocked,null,{timeout:30000});assert.equal(lab.data('Bandwiki.html').toString(),other);await a.shot('m8-anden-wiki');
 assert(lab.files().some(f=>f.mimeType==='application/json'&&!f.trashed&&f.data.includes('må ikke forsvinde')));lab.restore('Bandwiki.html',before);ok('a rebuilt or different wiki in the same file is never merged or overwritten, and the changes are backed up');
 // ---- English, as in any wiki that is not in Danish ----
 await a.open();await b.open();await b.page.evaluate(()=>$tw.wiki.addTiddler({title:'$:/language',text:'$:/languages/en-GB'}));await b.saved();await a.edit('Tags');await a.page.waitForTimeout(400);await b.edit('Tags');
 await b.lock.getByText('Anna Andersen is already editing “Tags”.').waitFor();await b.shot('m9-english');assert(!/[æøå]/i.test((await b.lock.textContent())));await b.lock.getByRole('button',{name:'Close my edit'}).click();ok('the same warning in English');
 assert(!lab.data('Bandwiki.html').toString().includes('@example.org'));assert.deepEqual(errors,[]);console.log('1..'+done);await browser.close();server.close();
})().catch(async e=>{console.error(e);console.error(errors);process.exit(1);});
