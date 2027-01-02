// npm run build:release first. Forge's AniMus packs: one JSON file on Drive with a large animation.
// node tests/media/pack-check.cjs <dir with test media> <screenshots or ""> <empty TiddlyWiki file> <Forge clone>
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
 const seed=fs.readFileSync(process.argv[4]).toString().replace(/(<script class="tiddlywiki-tiddler-store" type="application\/json">\[)/,(_,x)=>x+['cutout','abc','musical','animus-pack','animus-example-orchestra','instantwiki'].map(p=>JSON.stringify(JSON.parse(fs.readFileSync(path.join(process.argv[5],'plugins',p,'dist/plugin.json'),'utf8'))).replace(/</g,'\\u003C')).join(',')+','+JSON.stringify({title:'$:/language',text:'$:/languages/da-DK'})+',');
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



 const a=await person(owner),p=a.page,out=(shots||fs.mkdtempSync(path.join(os.tmpdir(),'pack-')))+'/',FILM='Min film (film)';
 // A large picture, so that the pack is sent in several pieces
 const big=require('node:crypto').randomBytes(2*1048576).toString('base64');
 await a.visit();await a.ready();
 await p.evaluate(([film,big])=>{const w=$tw.wiki;w.addTiddler({title:'Scene æ',type:'application/json','cutout-kind':'scene','cutout-project':'yes',text:JSON.stringify({id:'s',name:'Første',parts:[{asset:'Stort billede'}]})});
  w.addTiddler({title:'Stort billede',type:'image/png',text:big});w.addTiddler({title:'Film side',text:'<$musical-stage scene="'+film+'"/>'});
  w.addTiddler({title:film,type:'application/json','cutout-kind':'theatre','cutout-project':'yes',text:JSON.stringify({id:'f',scenes:[{source:'Scene æ'}],parts:[]})});},[FILM,big]);
 await a.saved();const before=lab.data('Bandwiki.html').length;
 const act=(x,type,param)=>x.page.evaluate(([type,param])=>$tw.rootWidget.dispatchEvent({type,param}),[type,param]);
 const note=x=>x.page.evaluate(()=>$tw.wiki.getTiddlerText('$:/temp/huwiki/animus-pack/note',''));
 const state=(x,want)=>x.page.waitForFunction(w=>{const t=$tw.wiki.filterTiddlers('[prefix[$:/temp/huwiki/animus-pack/]has[state]]')[0];return t&&$tw.wiki.getTiddler(t).fields.state===w&&!$tw.wiki.tiddlerExists('$:/temp/huwiki/animus-pack/busy');},want,{timeout:30000});
 const waiting=x=>x.page.evaluate(()=>$tw.wiki.getTiddlerText('$:/temp/huwiki/animus-pack/total'));
 await p.evaluate(()=>new $tw.Story({wiki:$tw.wiki}).navigateTiddler('AniMus-pakker'));await p.waitForTimeout(400);if(shots)await p.screenshot({path:out+'pakke-liste.png'});
 const b0=await p.evaluate(()=>document.querySelector('.huwiki-pack-row button').innerText);assert.match(b0,/AniMus-pakke/);
 await p.locator('.huwiki-pack-row button').first().click();await state(a,'ready');await a.saved();
 const PACK=[...lab.files()].map(f=>f.name).find(n=>n.endsWith('.animus.json')),pack=()=>JSON.parse(lab.data(PACK).toString('utf8')),TID=await p.evaluate(()=>$tw.wiki.filterTiddlers('[tag[$:/tags/huwiki/AniMusPack]]')[0]);
 assert.deepEqual(pack().map(t=>t.title).sort(),[FILM,'Scene æ','Stort billede'].sort());const wikiFile=()=>lab.data('Bandwiki.html').toString('utf8');
 assert(!wikiFile().includes(big.slice(0,200)));assert(wikiFile().includes('Film side'));assert(before-wikiFile().length>2.5e6);console.log(PACK,TID,before,wikiFile().length);
 ok('the animation is in one file on Drive, and the wiki is small');
 await a.visit();await a.ready();await state(a,'ready');const seq=await p.evaluate(()=>tiddlyDockState());await p.waitForTimeout(2500);
 assert.equal((await p.evaluate(()=>tiddlyDockState())).editSeq,seq.editSeq);assert.equal(seq.pending,false);assert.equal(await p.evaluate(()=>$tw.wiki.getTiddlerText('Stort billede').length),big.length);
 ok('it is read once when the wiki opens, and that is not an edit');
 // Change, add, delete: first in the wiki, and only then in the pack
 const rev1=lab.data(PACK);
 await p.evaluate(film=>{const w=$tw.wiki;w.addTiddler(new $tw.Tiddler(w.getTiddler('Scene æ'),{text:JSON.stringify({id:'s',name:'RETTET',parts:[{asset:'Nyt'}]})}));w.addTiddler({title:'Nyt',type:'image/png',text:'AAAA'});w.deleteTiddler('Stort billede');},FILM);
 await a.saved();assert.equal(Buffer.compare(lab.data(PACK),rev1),0);assert(wikiFile().includes('RETTET'));
 await a.visit();await a.ready();await state(a,'ready');await p.waitForTimeout(1000);
 assert.deepEqual(await p.evaluate(()=>[JSON.parse($tw.wiki.getTiddlerText('Scene æ')).name,$tw.wiki.tiddlerExists('Nyt'),$tw.wiki.tiddlerExists('Stort billede')]),['RETTET',true,false]);assert.equal(await waiting(a),'3');
 ok('changes are safe in the wiki before the pack is updated');
 if(shots){await p.evaluate(t=>new $tw.Story({wiki:$tw.wiki}).navigateTiddler(t),TID);await p.waitForTimeout(500);await p.screenshot({path:out+'pakke-aendret.png'});}
 const ID=lab.id(PACK);await act(a,'tm-animus-pack-update',TID);await p.waitForTimeout(300);await state(a,'ready');await a.saved();
 assert.equal(await note(a),'');assert.equal(await waiting(a),'0');assert.equal(lab.id(PACK),ID);assert.equal([...lab.files()].filter(f=>f.name.endsWith('.animus.json')).length,1);
 assert.deepEqual(pack().map(t=>t.title).sort(),[FILM,'Nyt','Scene æ'].sort());assert(lab.data(PACK).includes('RETTET')&&!wikiFile().includes('RETTET'));
 ok('the same file on Drive gets the new edition, and the wiki lets go of it');
 // Large again, and the connection is cut on the way
 await p.evaluate(big=>{const w=$tw.wiki;w.addTiddler({title:'Nyt',type:'image/png',text:big});},big);lab.cut(1048576);await p.waitForTimeout(300);await act(a,'tm-animus-pack-update',TID);await p.waitForTimeout(500);await state(a,'ready');await a.saved();
 assert.equal(await note(a),'');assert(lab.data(PACK).includes(big.slice(-200)));assert.equal(await waiting(a),'0');ok('a large edition arrives whole, also when the connection breaks');
 // Another person: selects the pack once, and both work with it
 const m=await person(member);await m.visit();await m.ready();await state(m,'access');
 if(shots)await m.page.evaluate(t=>new $tw.Story({wiki:$tw.wiki}).navigateTiddler(t),TID),await m.page.waitForTimeout(400),await m.page.screenshot({path:out+'pakke-adgang.png'});
 m.choose?m.choose([ID]):0;lab.picked([ID],member);await act(m,'tm-animus-pack-retry',TID);await state(m,'ready');
 assert.equal(await m.page.evaluate(()=>JSON.parse($tw.wiki.getTiddlerText('Scene æ')).name),'RETTET');ok('another person selects the pack once');
 const edit=(x,name)=>x.page.evaluate(name=>$tw.wiki.addTiddler(new $tw.Tiddler($tw.wiki.getTiddler('Scene æ'),{text:JSON.stringify({id:'s',name,parts:[{asset:'Nyt'}]})})),name);
 await edit(a,'FRA A');await act(a,'tm-animus-pack-update',TID);await p.waitForTimeout(300);await state(a,'ready');const mid=lab.data(PACK);
 await edit(m,'FRA M');await act(m,'tm-animus-pack-update',TID);await m.page.waitForTimeout(1500);console.log(await note(m));assert.match(await note(m),/Intet er overskrevet/);assert.equal(Buffer.compare(lab.data(PACK),mid),0);
 ok('nobody writes over somebody else');
 // Somebody changes the pack between two visits, and the wiki also has its own change
 const yes=x=>x.page.evaluate(()=>{const b=[...document.querySelectorAll('#tiddlydock-presence button')].find(x=>/^(Hent ind|Fetch)$/.test(x.textContent)&&x.offsetParent);if(b)b.click();}).catch(()=>{}),answers=setInterval(()=>{yes(a);yes(m);},100);
 await m.saved();await p.evaluate(()=>$tw.wiki.addTiddler({title:'Noget andet',text:'x'}));await a.saved();clearInterval(answers);
 assert(wikiFile().includes('FRA M')&&wikiFile().includes('Noget andet'));assert.equal(await p.evaluate(()=>JSON.parse($tw.wiki.getTiddlerText('Scene æ')).name),'FRA M');ok('a change to something in the pack, saved in the wiki by somebody else, is not lost by a save from here');
 await edit(a,'I WIKIEN');await a.saved();const other=pack();other.find(t=>t.title==='Scene æ').text=JSON.stringify({id:'s',name:'UDEFRA',parts:[{asset:'Nyt'}]});lab.restore(PACK,Buffer.from(JSON.stringify(other)));
 await a.visit();await a.ready();await state(a,'both');assert.equal(await p.evaluate(()=>JSON.parse($tw.wiki.getTiddlerText('Scene æ')).name),'I WIKIEN');
 await act(a,'tm-animus-pack-keep-pack',TID);await state(a,'ready');assert.equal(await p.evaluate(()=>JSON.parse($tw.wiki.getTiddlerText('Scene æ')).name),'UDEFRA');ok('two editions of the same: the person chooses');
 // InstantWiki: a Google document with headings, chosen from TiddlyDock's menu
 const Zip=require('jszip'),z=new Zip(),par=(t,s)=>'<w:p>'+(s?'<w:pPr><w:pStyle w:val="'+s+'"/></w:pPr>':'')+'<w:r><w:t>'+t+'</w:t></w:r></w:p>';
 const heads=Array.from({length:40},(_,n)=>par('Kapitel '+(n+1)+' om æbler',n%4?'Heading2':'Heading1')+par('Tekst til kapitel '+(n+1)+'.'));
 z.file('word/document.xml','<?xml version="1.0"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>'+heads.join('')+'</w:body></w:document>');z.file('[Content_Types].xml','<Types/>');
 const DOC=lab.add({name:'Undervisningsplan',mimeType:'application/vnd.google-apps.document',data:await z.generateAsync({type:'nodebuffer'}),by:owner});
 await a.saved();lab.picked([DOC],owner);await a.visit();await a.ready();await state(a,'ready');
 await p.evaluate(id=>{const b=google.picker.PickerBuilder.prototype;google.picker.PickerBuilder=class{constructor(){return new Proxy(this,{get:(t,k,self)=>k==='setCallback'?f=>{t.done=f;return self;}:k==='build'?()=>({setVisible(){setTimeout(()=>t.done({action:'picked',docs:[{id,name:'Undervisningsplan'}]}),50);}}):()=>self});}};},DOC);
 await a.menu();if(shots)await p.screenshot({path:out+'menu-dokument.png'});await p.getByRole('button',{name:/Lav tiddlere af et dokument/}).click();
 await p.getByText('2 · Gennemse og tilpas').waitFor({timeout:20000});assert.equal(await p.locator('.iw-preview li').count(),40);if(shots)await p.screenshot({path:out+'instantwiki.png',fullPage:false});
 const size0=await p.evaluate(()=>$tw.wiki.filterTiddlers('[!is[system]]').length);await p.getByRole('button',{name:/Importér i denne wiki/}).click();
 await p.getByRole('button',{name:/^(Importer|Importér|Import)$/}).first().click();await p.waitForTimeout(800);
 const made=await p.evaluate(()=>$tw.wiki.filterTiddlers('[prefix[Kapitel ]]').map(t=>[t,$tw.wiki.getTiddlerText(t).includes('Tekst til kapitel')]));assert.equal(made.length,40);assert(made.every(x=>x[1]));
 assert.equal(await p.evaluate(()=>$tw.wiki.filterTiddlers('[type[application/octet-stream]]').length),0);console.log(made.slice(0,3),size0);
 ok('a Google document with 40 headings becomes 40 tiddlers, from TiddlyDock\'s menu');
 assert.deepEqual(errors,[]);console.log('PASS',done);
})().catch(async e=>{console.error(e);try{await global.sharedBrowser.contexts()[0].pages()[0].screenshot({path:'/tmp/s2/fail.png'});}catch(_){}process.exitCode=1;}).finally(()=>process.exit());
