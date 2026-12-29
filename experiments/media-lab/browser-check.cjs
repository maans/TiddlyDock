// node experiments/media-lab/browser-check.cjs <dir with test media> [screenshot dir]
// Real built server + real TiddlyWiki in Chrome against local-host.cjs (no Google).
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),https=require('node:https'),os=require('node:os'),{execFileSync}=require('node:child_process'),crypto=require('node:crypto');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../..'),dir=path.resolve(process.argv[2]),shots=process.argv[3];
const owner=process.env.LAB_OWNER||'owner@example.org';
const lab=require('./local-host.cjs')({file:root+'/build/media-lab/Lab.js',owner});
const names=fs.readdirSync(dir).sort(),source=n=>fs.readFileSync(path.join(dir,n));
const pick=ext=>names.find(n=>n.endsWith(ext));
const errors=[],done=[];const ok=t=>{done.push(t);console.log('ok',done.length,'-',t);};
(async()=>{
 lab.as('someone@example.org');assert.throws(()=>lab.call('labOpen'),/Owner only/);lab.as();
 ok('another account cannot open the lab');
 // One local HTTPS server plays both the Apps Script page and googleapis.com, so
 // the browser applies its real CORS rules. Every other host ends here as well.
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'lab-'));
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','2','-subj','/CN=localhost','-keyout',tmp+'/k','-out',tmp+'/c'],{stdio:'ignore'});
 const host='n-local-0lu-script.googleusercontent.com',url='https://'+host+'/';
 const server=https.createServer({key:fs.readFileSync(tmp+'/k'),cert:fs.readFileSync(tmp+'/c')},(req,res)=>{
  if(req.headers.host==='www.googleapis.com')return lab.browser(req,res);
  if(req.headers.host!==host||req.url!=='/'){res.writeHead(404);return res.end();}
  res.setHeader('Content-Type','text/html; charset=utf-8');res.end(lab.call('labOpen'));
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--no-proxy-server','--host-resolver-rules=MAP * 127.0.0.1:'+server.address().port]});
 const context=await browser.newContext({viewport:{width:1200,height:850},acceptDownloads:true,ignoreHTTPSErrors:true}),outside=[];
 await context.exposeFunction('localRpc',(method,arg)=>{try{return {value:lab.call(method,arg)};}catch(e){return {error:e.message};}});
 let choice=ids=>ids;const offered=[];
 await context.exposeFunction('localChoose',ids=>{offered.push(ids);const l=choice(ids);if(l)lab.picked(l);return l;});
 await context.addInitScript(folder=>{
  const make=(ok,bad)=>new Proxy({},{get:(_,k)=>k==='withSuccessHandler'?f=>make(f,bad):k==='withFailureHandler'?f=>make(ok,f):
   arg=>{window.localRpc(k,arg).then(r=>r.error?bad&&bad(Error(r.error)):ok&&ok(r.value));}});
  class View{setIncludeFolders(){return this;}setSelectFolderEnabled(){return this;}setMode(){return this;}setOwnedByMe(){return this;}setMimeTypes(){this.files=true;return this;}setLabel(){return this;}setParent(id){(window.localParents=window.localParents||[]).push(id);return this;}setEnableDrives(){return this;}setFileIds(ids){this.ids=ids.split(',');return this;}}
  class Builder{constructor(){for(const k of ['enableFeature','setAppId','setDeveloperKey','setOAuthToken','setLocale','setSize','setOrigin','setTitle'])this[k]=()=>this;}
   addView(v){this.files=!!v.files;this.ids=v.ids;return this;}
   setCallback(f){this.f=f;return this;}build(){if(this.ids)return {setVisible:()=>window.localChoose(this.ids).then(l=>this.f(l?{action:'picked',docs:l.map(id=>({id}))}:{action:'cancel'}))};return {setVisible:()=>setTimeout(()=>this.f({action:'picked',docs:this.files?window.localPick:[{id:window.localFolder}]}),0)};}}
  window.google={script:{run:make(),host:{origin:location.origin}},picker:{DocsView:View,PickerBuilder:Builder,ViewId:{},DocsViewMode:{},Action:{PICKED:'picked',CANCEL:'cancel'},Response:{DOCUMENTS:'docs'},Document:{ID:'id',NAME:'name'},Feature:{}}};
  window.gapi={load:(_,o)=>(o.callback||o)()};
 });
 context.on('request',q=>{const u=q.url();if(!u.startsWith(url)&&!/^(?:blob|data):/.test(u)&&!u.startsWith('https://www.googleapis.com/')&&u!=='https://raw.githubusercontent.com/maans/TiddlyDock/main/assets/tiddlydock-64.png'&&u!=='https://example.invalid/x.png')outside.push(u);});
 async function open(){
  const page=await context.newPage();
  global.labPage=page;page.on('console',m=>{if(m.type()==='warning'&&/Waveform/.test(m.text()))errors.push(m.text());});page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);await page.waitForSelector('.dock-media .dock-item',{state:'attached'});
  await page.evaluate(id=>{window.localFolder=id;if($tw.wiki.getTiddlerText('$:/language')!=='$:/languages/da-DK')$tw.wiki.addTiddler(new $tw.Tiddler({title:'$:/language',text:'$:/languages/da-DK'}));},lab.folder());
  return page;
 }
 let page=await open();
 assert.equal(await page.locator('#media-lab').count(),0);
 const toggle=()=>page.locator('#tiddlydock-toolbar button[aria-controls]'),notice=()=>page.locator('.dock-notice'),item=name=>page.locator('.dock-media').getByRole('button',{name});
 const menu=async()=>{if(await toggle().getAttribute('aria-expanded')!=='true')await toggle().click();};
 const exists=(t,ms=300000)=>page.waitForFunction(t=>$tw.wiki.tiddlerExists(t),t,{timeout:ms});
 const upload=async file=>{await menu();const [chooser]=await Promise.all([page.waitForEvent('filechooser'),item('Upload fil').click()]);await chooser.setFiles(file);};
 await menu();await page.locator('.dock-media').getByText('Til TiddlyDock Media Lab').waitFor();if(shots)await page.screenshot({path:path.join(shots,'menu.png')});
 lab.cut(Math.floor(Math.max(...names.map(n=>source(n).length))/3));
 for(const name of names){
  await upload(path.join(dir,name));await exists(name);await notice().getByText('ligger nu i TiddlyDock Media Lab').waitFor();
  assert.equal(await toggle().getAttribute('aria-expanded'),'false');assert.equal(await page.locator('.tc-tiddler-frame[data-tiddler-title="'+name+'"]').count(),1);
  assert.equal(Buffer.compare(lab.data(name),source(name)),0);
 }
 assert.deepEqual(await page.evaluate(()=>$tw.wiki.filterTiddlers('[has[forge-media-ref]!has[modified]]')),[]);
 assert.equal(lab.stats.serverChunks,0);assert.equal(lab.stats.directUpload,names.length+1);
 ok(names.length+' files uploaded directly and byte-identical, one resumed after a broken connection');
 const saved=p=>p.waitForFunction(()=>{const s=tiddlyDockState();return s.status==='saved'&&!s.pending&&!s.busy;},null,{timeout:60000});
 await saved(page);
 const html=()=>lab.data('Media Lab.html').toString('utf8');
 for(const n of names){
  assert(!html().includes(source(n).toString('base64').slice(0,400)),'media bytes in wiki');
  assert(html().includes(crypto.createHash('sha256').update(source(n)).digest('hex')));
 }
 assert(!html().includes('blob:http')&&!html().includes('Bearer local')&&!html().includes('upload_id')&&!html().includes('local-only'));
 ok('autosave stored references only');
 await page.close();page=await open();
 const dlg=page.locator('.forge-lightbox');
 const show=async n=>{await toggle().focus();await page.evaluate(n=>{$tw.rootWidget.dispatchEvent({type:'tm-forge-open-media',param:n});},n);};
 const close=async()=>{await dlg.getByRole('button',{name:'Luk'}).click();await dlg.waitFor({state:'detached'});};
 const shot=n=>shots?page.screenshot({path:path.join(shots,n+'.png')}):null;
 const png=pick('.png'),wav=pick('.wav'),mp4=(pick('.mp4')||pick('.m4v')),pdf=pick('.pdf');
 lab.origins.read=false;lab.bump(1);await show(png);await dlg.locator('img').waitFor();
 assert(await dlg.locator('img').evaluate(i=>i.naturalWidth>0));assert.equal(lab.stats.bumps,1);
 await dlg.locator('[data-route=server]').waitFor();lab.origins.read=true;
 ok('direct read blocked by CORS: server path takes over, although Drive bumps the version during the first read');
 await dlg.getByRole('button',{name:'Fuld størrelse'}).click();
 assert(await dlg.locator('img').evaluate(i=>i.clientWidth===i.naturalWidth));await shot('billede');
 await dlg.getByRole('button',{name:'Tilpas til skærm'}).click();
 const at=names.indexOf(png);
 await page.keyboard.press(at<names.length-1?'ArrowRight':'ArrowLeft');
 await dlg.getByText((at<names.length-1?at+2:at)+' / '+names.length).waitFor();
 await page.keyboard.press('Escape');await dlg.waitFor({state:'detached'});
 assert(await page.evaluate(()=>document.activeElement.getAttribute('aria-controls')==='tiddlydock-toolbar-content'));
 ok('lightbox: full size, arrow keys, Escape and focus return');
 await show(wav);await dlg.locator('.forge-media-waveform').waitFor();
 const audio=dlg.locator('audio');
 await dlg.locator('.forge-media-waveform').click({position:{x:Math.floor((await dlg.locator('.forge-media-waveform').boundingBox()).width/2),y:40}});
 assert(await audio.evaluate(a=>Math.abs(a.currentTime/a.duration-.5)<.02));
 await audio.evaluate(a=>a.play());await page.waitForFunction(()=>{const a=document.querySelector('.forge-lightbox audio');return a.currentTime>a.duration*.55;});
 ok('audio plays and the waveform seeks');
 await dlg.getByRole('button',{name:'Redigér udsnit i AudioSuite'}).click();
 const canvas=dlg.locator('.AudioSuite-waveform-editor__canvas');await canvas.waitFor();
 assert(await audio.evaluate(a=>a.paused));
 await page.waitForFunction(()=>{const c=document.querySelector('.AudioSuite-waveform-editor__canvas'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;const s=new Set();for(let i=0;i<d.length;i+=4)s.add(d[i]+','+d[i+1]+','+d[i+2]);return s.size>3;});
 await page.waitForTimeout(400);
 const b=await canvas.boundingBox();
 await page.mouse.move(b.x+b.width-3,b.y+b.height*.7);await page.mouse.down();await page.mouse.move(b.x+b.width*.613,b.y+b.height*.7,{steps:8});await page.mouse.up();
 const region=wav+' – udsnit';
 await page.waitForFunction(t=>$tw.wiki.getTiddler(t),region);
 await page.waitForTimeout(500);
 const f=await page.evaluate(t=>({...$tw.wiki.getTiddler(t).fields}),region);
 console.log('  region',f['start-seconds'],f['end-seconds'],f['end-timecode']);
 assert(Number(f['end-seconds'])>0&&!Number.isInteger(Number(f['end-seconds'])));assert.equal(f['audio-source-title'],wav);
 assert(!JSON.stringify(f).includes('blob:'));
 assert(await dlg.getByRole('button',{name:/Transcribe/}).isDisabled());
 await canvas.focus();await page.keyboard.press('t');
 await dlg.getByText('Transskription er slået fra').waitFor();await shot('audiosuite');
 assert.equal(await page.evaluate(()=>$tw.wiki.filterTiddlers('[all[tiddlers+shadows]prefix[$:/plugins/NoteStreams/]]').length),0);
 ok('AudioSuite editor edits a region with millisecond times; transcription blocked');
 await close();await saved(page);assert(html().includes(region));
 await show(wav);await dlg.locator('audio').waitFor();await dlg.getByRole('button',{name:'Redigér udsnit i AudioSuite'}).click();
 assert((await dlg.locator('.AudioSuite-waveform-editor').count())===1);await close();
 ok('region autosaved and reopened');
 lab.expire();await show(mp4);await dlg.locator('video').waitFor();await dlg.locator('[data-route=direct]').waitFor();
 await dlg.locator('video').evaluate(async v=>{v.muted=true;v.currentTime=v.duration/2;await new Promise(r=>v.onseeked=r);});
 assert(await dlg.locator('video').evaluate(v=>v.videoWidth>0&&Math.abs(v.currentTime-v.duration/2)<.1));
 await shot('video');await close();ok('video read directly, with an expired token renewed once; seeks');
 const before=lab.stats.rangeBytes;await show(pdf);await dlg.locator('canvas').waitFor();
 await page.waitForFunction(()=>{const c=document.querySelector('.forge-lightbox canvas');if(!c||!c.width)return false;const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let dark=0;for(let i=0;i<d.length;i+=4)if(d[i+3]>0&&d[i]<200)dark++;return dark>20;},null,{timeout:30000});
 const read=lab.stats.rangeBytes-before;await shot('pdf');await close();
 console.log('  pdf bytes read',read,'of',source(pdf).length);
 if(source(pdf).length>8*1024*1024)assert(read<source(pdf).length/4);ok('PDF renders from range reads');
 // In the tiddlers themselves. Files above the limit wait for a click.
 const frame=t=>page.locator('.tc-tiddler-frame[data-tiddler-title="'+t+'"]'),story=async l=>{await page.evaluate(l=>$tw.wiki.addTiddler({title:'$:/StoryList',list:l}),l);await page.waitForFunction(n=>document.querySelectorAll('.tc-tiddler-frame').length===n,l.length);};
 await saved(page);const edits=await page.evaluate(()=>tiddlyDockState().editSeq);
 for(const [n,tag] of [[png,'img'],[wav,'audio'],[mp4,'video']]){
  await story([n]);const size=source(n).length,limit=(tag==='img'?25:12)*1048576;
  if(size>limit)await frame(n).getByRole('button',{name:/Hent|Vis billede/}).click();
  await frame(n).locator('.forge-private-media '+tag).waitFor({timeout:60000});
  await page.waitForFunction(([t,tag])=>{const e=document.querySelector('.tc-tiddler-frame[data-tiddler-title="'+t+'"] '+tag);return tag==='img'?e.naturalWidth>0:e.duration>0;},[n,tag]);
  await shot('tiddler-'+tag);
 }
 await story([pdf]);await frame(pdf).locator('canvas').waitFor();
 assert.equal(await page.evaluate(()=>tiddlyDockState().editSeq),edits,'rendering must not look like an edit');
 for(const [n,label] of [[wav,'Redigér udsnit'],[mp4,'Vis stort']]){await story([n]);if(source(n).length>12*1048576)await frame(n).getByRole('button',{name:/Hent/}).click();await frame(n).getByRole('button',{name:label}).click();await dlg.waitFor();await dlg.getByRole('button',{name:'Luk'}).click();await dlg.waitFor({state:'detached'});}
 ok('image, audio, video and PDF show in their own tiddlers without marking the wiki as changed');
 await story([png]);await frame(png).locator('.forge-private-media img').click();await dlg.locator('img').waitFor();await close();
 const seen=lab.stats.directRead;
 await page.evaluate(n=>$tw.wiki.addTiddler({title:'Side',text:'[img width=120 ['+n+']] {{'+n+'}} [img[https://example.invalid/x.png]]'}),png);
 await story(['Side']);
 await page.waitForFunction(()=>{const l=document.querySelectorAll('.tc-tiddler-frame[data-tiddler-title="Side"] img');return l.length===3&&l[0].naturalWidth>0&&l[0].width===120&&l[1].naturalWidth>0&&l[2].getAttribute('src')==='https://example.invalid/x.png';});
 assert.equal(lab.stats.directRead,seen);
 await page.evaluate(()=>$tw.wiki.addTiddler({title:'Side',text:'tom'}));
 ok('[img[...]] with width, transclusion and click to enlarge; reused without a new download; other images untouched');
 const downloads=lab.stats.directRead;lab.deny(true);
 for(let n=0;n<2;n++){await show(png);await dlg.locator('img').waitFor();await close();}
 assert.equal(lab.stats.directRead,downloads);lab.deny(false);
 ok('the lightbox shows a file again at once, without fetching or asking');
 const again=async()=>{await page.goto(url);await page.waitForSelector('.dock-media .dock-item',{state:'attached'});await page.evaluate(id=>{window.localFolder=id;},lab.folder());};
 await saved(page);await again();
 lab.deny(true);await show(png);await dlg.getByText('Den private fil kunne ikke læses').waitFor();assert.equal(await dlg.locator('img').count(),0);await close();
 await story([png]);await frame(png).getByText('Den private fil kunne ikke læses').waitFor();lab.deny(false);await story(['GettingStarted']);
 ok('revoked access shows an error and no image on a new page');
 const kept=lab.data(png);lab.tamper(png);await show(png);await dlg.getByText('Den private fil kunne ikke læses').waitFor();assert.equal(await dlg.locator('img').count(),0);await close();lab.restore(png,kept);
 ok('changed content is refused on both paths');
 // Closing while a large file is still loading must cancel quietly.
 await show(wav);await dlg.getByRole('button',{name:'Luk'}).click();await dlg.waitFor({state:'detached'});
 const [download]=await Promise.all([page.waitForEvent('download'),page.evaluate(()=>$tw.rootWidget.dispatchEvent({type:'tm-save-wiki'}))]);
 const local=fs.readFileSync(await download.path(),'utf8');
 assert(local.includes('tiddlywiki-tiddler-store')&&local.includes(region)&&!local.includes('__TIDDLYDOCK_CONTEXT__='));
 ok('native Save still downloads a clean local HTML file');
 await page.setViewportSize({width:390,height:760});await show(wav);await dlg.locator('.forge-media-waveform').waitFor();
 await dlg.getByRole('button',{name:'Redigér udsnit i AudioSuite'}).click();
 assert(await dlg.evaluate(d=>d.getBoundingClientRect().right<=innerWidth&&d.scrollWidth<=d.clientWidth+1),'dialog overflows on phone width');
 await shot('mobil');await close();await menu();const fit=await page.locator('#tiddlydock-toolbar-content').boundingBox();assert(fit.x>=0&&fit.x+fit.width<=390);await shot('menu-mobil');await toggle().click();ok('fits a 390 px wide screen');
 // Files that were on Drive before, chosen in the picker.
 const own={photo:lab.add({name:'Øvelokale.png',mimeType:'image/png',data:source(png)}),tune:lab.add({name:'Band [live].m4a',mimeType:'audio/x-m4a',data:source(wav),shared:true}),
  open:lab.add({name:'Lab åben.png',mimeType:'image/png',data:Buffer.concat([source(png),Buffer.from([1])]),shared:true,permissions:['user','anyone']}),
  other:lab.add({name:'Andens.png',mimeType:'image/png',data:source(png),shared:true,ownedByMe:false}),doc:lab.add({name:'Noter',mimeType:'application/vnd.google-apps.document',data:Buffer.from('x')})};
 const choose=async list=>{await page.evaluate(l=>{window.localPick=l;},list.map(k=>({id:own[k],name:k})));await menu();await item('Tilføj fil fra Drev').click();};
 await choose(['photo','tune','open','other','doc']);
 assert.equal(await page.evaluate(()=>window.localParents.at(-1)),lab.folder());
 await notice().getByText('doc: filtypen kan ikke bruges').waitFor();for(const t of ['Øvelokale.png','Band live .m4a','Lab åben.png','Andens.png'])await exists(t);await notice().getByRole('button',{name:'Luk'}).click();assert.equal(await notice().count(),0);
 const uploadsBefore=lab.files().length;await story(['Øvelokale.png']);await frame('Øvelokale.png').locator('.forge-private-media img').waitFor();
 lab.change(own.photo,{name:'Nyt navn.png',parents:['EnAndenMappe1'],shared:true});await story(['GettingStarted']);await story(['Øvelokale.png']);await frame('Øvelokale.png').locator('.forge-private-media img').waitFor();
 await choose(['photo']);await notice().getByText('findes allerede i wikien').waitFor();
 await saved(page);lab.change(own.photo,{data:Buffer.concat([source(png),Buffer.from([7])])});await again();await story(['GettingStarted']);await story(['Øvelokale.png']);await frame('Øvelokale.png').getByText('kunne ikke læses').waitFor();
 await choose(['photo']);await frame('Øvelokale.png').locator('.forge-private-media img').waitFor();
 assert.equal(lab.files().length,uploadsBefore);await saved(page);assert(html().includes(own.tune)&&html().includes(own.other)&&!html().includes(own.doc));await story(['GettingStarted']);
 ok('existing Drive files are linked without copying; moving is fine, changed content must be chosen again');
 // The fallback for uploads: no CORS answer, and Apps Script refusing the header.
 await page.setViewportSize({width:1200,height:850});await page.evaluate(id=>{window.localFolder=id;},lab.folder());
 for(const [title,on,off] of [['Uden CORS',()=>{lab.origins.upload=false;},()=>{lab.origins.upload=true;}],['Uden Origin',()=>lab.refuse(true),()=>lab.refuse(false)]]){
  const before=lab.stats.serverChunks;on();
  await upload({name:title+'.wav',mimeType:'audio/wav',buffer:source(wav)});await exists(title+'.wav',120000);
  assert(lab.stats.serverChunks>before);off();
 }
 await upload([{name:'To.png',mimeType:'image/png',buffer:source(png)},{name:'To.png',mimeType:'image/png',buffer:source(png)}]);await exists('To.png (2)');await notice().getByText('2 filer ligger nu i').waitFor();
 await upload({name:'x.txt',mimeType:'text/plain',buffer:Buffer.from('x')});await notice().getByText('x.txt: filtypen kan ikke bruges').waitFor();
 ok('uploads fall back to server chunks when the direct path is refused');
 // A member of a shared wiki: same wiki, but no file selected yet.
 await saved(page);await page.close();lab.forget();const savesBefore=lab.stats.wikiSaves;
 page=await open();const badge=page.locator('.dock-count');await badge.waitFor();
 const total=await page.evaluate(()=>new Set($tw.wiki.filterTiddlers('[has[forge-media-ref]!has[draft.of]]').map(t=>$tw.wiki.getTiddler(t).fields['forge-media-ref'])).size);
 assert.equal(await badge.textContent(),String(total));const grant=()=>item(/skal vælges/);
 await story([png]);const inline=frame(png).getByRole('button',{name:'Vælg filen'});await inline.waitFor();await shot('adgang-lukket');
 await menu();await page.getByText(total+' filer skal vælges').waitFor();await shot('adgang');
 choice=()=>null;await grant().click();await page.waitForTimeout(200);assert.equal(await badge.textContent(),String(total));
 const pngId=lab.id(png),wavId=lab.id(wav);
 choice=ids=>ids.filter(x=>x!==wavId);await inline.click();
 await notice().getByText(wav+' blev ikke valgt').waitFor();assert.equal(await badge.textContent(),'1');assert.equal(offered.at(-1).length,total);assert(offered.at(-1).includes(pngId));
 await frame(png).locator('.forge-private-media img').waitFor();await shot('adgang-rest');
 choice=ids=>ids;await menu();await grant().click();await badge.waitFor({state:'detached'});assert.deepEqual(offered.at(-1),[wavId]);
 // A file added later by somebody else: only that one is asked for.
 const late=lab.add({name:'Ny node.png',mimeType:'image/png',data:Buffer.concat([source(png),Buffer.from([9])]),shared:true}),lateBytes=Buffer.concat([source(png),Buffer.from([9])]);
 assert.equal(await page.evaluate(()=>tiddlyDockState().editSeq),0,'asking for access must not look like an edit');assert.equal(lab.stats.wikiSaves,savesBefore);
 await page.evaluate(([id,size,revision])=>{const ref={version:1,storage:'tiddlydock',id,mime:'image/png',size,revision};$tw.wiki.addTiddler({title:'Ny node',type:ref.mime,text:'',_canonical_uri:'tiddlydock-media:'+id,'forge-media-ref':JSON.stringify(ref),'av-file-id':id,'av-mime':ref.mime,'forge-media-pending':'no'});},[late,lateBytes.length,crypto.createHash('sha256').update(lateBytes).digest('hex')]);
 await badge.waitFor();lab.change(late,{data:source(png)});await menu();await grant().click();await notice().getByText('Ny node er ændret på Drev').waitFor();
 lab.change(late,{data:lateBytes});await menu();await grant().click();await badge.waitFor({state:'detached'});assert.deepEqual(offered.at(-1),[late]);
 await story(['Ny node']);await frame('Ny node').locator('.forge-private-media img').waitFor();
 ok('a member sees a number on the TiddlyDock button and one menu item, or opens access from the tiddler');
 // The token must not be reachable as page state.
 assert.equal(await page.evaluate(()=>{const seen=[];for(const k of Object.getOwnPropertyNames(window)){try{const v=window[k];if(typeof v==='string'&&v.includes('local-only')||v&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&JSON.stringify(v).includes('local-only'))seen.push(k);}catch(_){}}return seen.concat(JSON.stringify([{...localStorage},{...sessionStorage}]).includes('local-only')?['storage']:[]).join();}),'');
 ok('no token in window, storage or wiki');
 assert.equal(lab.stats.wholeMediaReads,0);assert.deepEqual(outside,[]);assert.deepEqual(errors,[]);
 ok('no whole-file server reads, outside requests or page errors');
 await browser.close();server.close();console.log('PASS',done.length);
})().catch(async e=>{console.error(e.message,errors);if(global.labPage&&shots)await global.labPage.screenshot({path:path.join(shots,'fejl.png')}).catch(()=>{});if(global.labPage)console.error(await global.labPage.evaluate(()=>document.querySelector('.forge-lightbox')?.outerHTML.slice(-1500)).catch(String));process.exit(1);});
