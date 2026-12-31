// npm run build:release first. Forge's two publishers save on Drive in TiddlyDock, and work as always elsewhere.
// node tests/media/publisher-check.cjs <dir with test media> <screenshots or ""> <empty TiddlyWiki file> <Forge clone>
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
 const seed=fs.readFileSync(process.argv[4]).toString().replace(/(<script class="tiddlywiki-tiddler-store" type="application\/json">\[)/,(_,x)=>x+['site-publisher','print-article'].map(p=>JSON.stringify(JSON.parse(fs.readFileSync(path.join(process.argv[5],'plugins',p,'dist/plugin.json'),'utf8'))).replace(/</g,'\\u003C')).join(',')+','+JSON.stringify({title:'$:/language',text:'$:/languages/da-DK'})+',');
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


 const a=await person(owner),p=a.page,out=(shots||fs.mkdtempSync(path.join(os.tmpdir(),'pub-')))+'/';
 await a.visit();await a.ready();await a.write('Sangbog','! Hej\n\nEn sang om æbler.');await a.story(['Sangbog']);
 const send=type=>p.evaluate(type=>$tw.rootWidget.dispatchEvent({type,param:'Sangbog'}),type);
 // PDF
 await send('tm-huwiki-print-article');
 const pdfButton=p.getByRole('button',{name:'Gem på Drev'});await pdfButton.waitFor();await p.waitForFunction(()=>[...document.querySelectorAll('.huprint-bar button')].some(b=>b.textContent==='Gem på Drev'&&!b.disabled),null,{timeout:60000});
 await p.screenshot({path:out+'pdf.png'});await pdfButton.click();
 const show=p.getByRole('button',{name:'Sangbog.pdf',exact:true});await show.waitFor();await p.screenshot({path:out+'pdf-saved.png'});
 await pdfButton.click();await p.getByText('Filen ligger allerede på Drev').waitFor();
 await show.click();assert.equal(await p.locator('.huprint-overlay').count(),0);
 const tid=t=>p.evaluate(t=>{const f=$tw.wiki.getTiddler(t).fields;return {type:f.type,text:f.text,uri:f._canonical_uri,size:Number(f['drive-file-size'])};},t);
 const pdf=await tid('Sangbog.pdf');console.log(pdf);assert.equal(pdf.type,'application/pdf');assert.equal(pdf.text,'');assert.equal(pdf.uri,'./Sangbog.pdf');
 const fetchFile=async name=>{const [d]=await Promise.all([p.waitForEvent('download'),p.getByRole('button',{name}).first().click()]);return {name:d.suggestedFilename(),data:fs.readFileSync(await d.path())};};
 await p.waitForTimeout(1500);await p.screenshot({path:out+'pdf-tiddler.png'});
 let got=await fetchFile(/^Hent PDF/);assert.equal(got.name,'Sangbog.pdf');assert.equal(Buffer.compare(got.data,lab.data('Sangbog.pdf')),0);assert.equal(got.data.subarray(0,5).toString(),'%PDF-');
 ok('PDF: saved on Drive, an ordinary address in the wiki, downloaded from the wiki byte for byte');
 // HTML
 const site=async()=>{await send('tm-huwiki-sitepublisher');await p.waitForFunction(()=>[...document.querySelectorAll('.husp-tools button')].some(b=>b.textContent==='Gem på Drev'&&!b.hidden&&!b.disabled),null,{timeout:60000});};
 await site();await p.screenshot({path:out+'html.png'});await p.locator('.husp-tools').getByRole('button',{name:'Gem på Drev'}).click();
 const title=await p.locator('.husp-status button').textContent();await p.screenshot({path:out+'html-saved.png'});await p.locator('.husp-status button').click();
 const page=await tid(title);console.log(title,page);assert.equal(page.type,'text/html');assert.equal(page.text,'');
 await p.waitForTimeout(500);got=await fetchFile(/^Hent HTML/);assert.equal(got.name,title);assert.equal(Buffer.compare(got.data,lab.data(title)),0);
 await p.getByRole('button',{name:'Vis siden her'}).click();const frame=p.frameLocator('.forge-media-page');await frame.getByText('En sang om æbler.').first().waitFor();await p.screenshot({path:out+'html-tiddler.png'});
 assert.equal(await p.evaluate(()=>{try{return !!document.querySelector('.forge-media-page').contentDocument;}catch(e){return false;}}),false);
 ok('HTML: the same, and it can be shown in the wiki, shut off from it');
 // A changed edition gets a number of its own
 await a.write('Sangbog','! Hej\n\nEn ny sang.');await site();await p.waitForTimeout(1500);await p.locator('.husp-tools').getByRole('button',{name:'Gem på Drev'}).click();
 await p.locator('.husp-status button').waitFor();const second=await p.locator('.husp-status button').textContent();assert.equal(second,title.replace('.html',' (2).html'));assert(lab.data(title)&&lab.data(second));await p.locator('.husp-status button').click();
 await a.saved();const wikiFile=lab.data('Bandwiki.html').toString('utf8');
 assert(!wikiFile.includes('JVBERi')&&!wikiFile.includes(lab.data('Sangbog.pdf').toString('base64').slice(0,300)));
 const before=seed.length;console.log('wiki grew by',wikiFile.length-before,'pdf',pdf.size,'html',page.size);
 ok('a new edition overwrites nothing, and the files are not inside the wiki');
 // The member may see it; a reader without write access gets no button.
 // On its own: as before
 fs.writeFileSync(out+'Bandwiki.html',wikiFile);const q=await p.context().newPage();await q.goto('file://'+out+'Bandwiki.html');await q.waitForFunction(()=>window.$tw&&$tw.rootWidget&&$tw.rootWidget.eventListeners['tm-huwiki-sitepublisher']);
 await q.evaluate(()=>$tw.rootWidget.dispatchEvent({type:'tm-huwiki-sitepublisher',param:'Sangbog'}));await q.waitForFunction(()=>[...document.querySelectorAll('.husp-tools button')].some(b=>b.textContent==='Hent HTML'&&!b.disabled));
 assert.equal(await q.getByRole('button',{name:'Gem på Drev'}).count(),0);await q.screenshot({path:out+'alone.png'});
 const [d]=await Promise.all([q.waitForEvent('download'),q.getByRole('button',{name:'Hent HTML'}).click()]);assert(d.suggestedFilename().endsWith('.html'));await q.getByRole('button',{name:/Luk/}).click();
 await q.evaluate(()=>$tw.rootWidget.dispatchEvent({type:'tm-huwiki-print-article',param:'Sangbog'}));await q.locator('.huprint-bar a[download]').waitFor({timeout:60000});assert.equal(await q.getByRole('button',{name:'Gem på Drev'}).count(),0);
 ok('outside TiddlyDock there is no button, and both download as before');
 assert.deepEqual(errors,[]);console.log('PASS',done);
})().catch(async e=>{console.error(e);try{await global.sharedBrowser.contexts()[0].pages()[0].screenshot({path:'/tmp/s2/fail.png'});}catch(_){}process.exitCode=1;}).finally(()=>process.exit());
